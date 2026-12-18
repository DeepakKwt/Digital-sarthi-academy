import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  SlidingWindowLimiter,
  createSessionToken,
  extractBearerToken,
  hashPassword,
  requireSameOriginJson,
  securityHeaders,
  verifyEnvPasscode,
  verifyPassword,
  verifySessionToken,
} from './server/security.ts';
import {
  claimAdminCredentialHash,
  createBooking,
  deleteBooking,
  getAdminCredentialHash,
  getSheetsConfig,
  listBookings,
  markBookingsSynced,
  saveSheetsConfig,
  updateBookingStatus,
} from './server/store.ts';
import {
  sanitizeText,
  validateBookingInput,
  type BookingStatus,
} from './src/utils/bookingValidation.ts';
import { parseSpreadsheetId } from './src/utils/sheetsHelpers.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const bookingLimiter = new SlidingWindowLimiter(10 * 60 * 1000, 15);
const authLimiter = new SlidingWindowLimiter(15 * 60 * 1000, 12);

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'प्रमाणीकरण आवश्यक है। कृपया स्टाफ लॉगिन करें।' });
    return;
  }
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'सत्र समाप्त या अमान्य है। कृपया पुनः लॉगिन करें।' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'digital-sarthi-academy', timestamp: new Date().toISOString() });
  });

  // Public demo booking endpoint
  app.post('/api/bookings', requireSameOriginJson, async (req, res) => {
    const ip = getClientIp(req);
    if (!bookingLimiter.allow(ip)) {
      res.status(429).json({
        error: 'बहुत अधिक अनुरोध भेजे गए हैं। कृपया कुछ मिनट बाद पुनः प्रयास करें।',
      });
      return;
    }

    const validation = validateBookingInput(req.body ?? {});
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    try {
      const created = await createBooking(validation.data);
      res.status(201).json({
        booking: {
          id: created.id,
          referenceId: created.referenceId,
          name: created.name,
          phone: created.phone,
          village: created.village,
          course: created.course,
          batch: created.batch,
          createdAt: created.createdAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'बुकिंग सेव करने में समस्या आई। कृपया पुनः प्रयास करें।' });
    }
  });

  // Staff Admin status check (never exposes credentials or bookings)
  app.get('/api/admin/status', (_req, res) => {
    const hasEnv = getEnvPasscode().length > 0;
    const hasHash = getAdminCredentialHash() !== null;
    res.json({
      configured: hasEnv || hasHash,
      needsBootstrap: !hasEnv && !hasHash,
      mode: hasEnv ? 'env' : hasHash ? 'claimed' : 'unclaimed',
    });
  });

  // One-time first-run admin password setup when ADMIN_PASSCODE is unset
  app.post('/api/admin/bootstrap', requireSameOriginJson, async (req, res) => {
    const ip = getClientIp(req);
    if (!authLimiter.allow(`bootstrap:${ip}`)) {
      res.status(429).json({ error: 'बहुत अधिक प्रयास। कृपया थोड़ी देर बाद प्रयास करें।' });
      return;
    }

    if (getEnvPasscode().length > 0) {
      res.status(409).json({ error: 'एडमिन पासकोड पहले से सर्वर एनवायरनमेंट में सेट है।' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 8 || password.length > 100) {
      res.status(400).json({ error: 'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।' });
      return;
    }

    const hashed = hashPassword(password);
    const claimed = await claimAdminCredentialHash(hashed);
    if (!claimed) {
      res.status(409).json({ error: 'एडमिन पासवर्ड पहले ही सेट किया जा चुका है।' });
      return;
    }

    const token = createSessionToken();
    res.status(201).json({ token });
  });

  // Staff Admin Login
  app.post('/api/admin/login', requireSameOriginJson, (req, res) => {
    const ip = getClientIp(req);
    if (!authLimiter.allow(`login:${ip}`)) {
      res.status(429).json({ error: 'बहुत अधिक लॉगिन प्रयास। कृपया कुछ मिनट बाद प्रयास करें।' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!password) {
      res.status(400).json({ error: 'कृपया पासवर्ड दर्ज करें।' });
      return;
    }

    const envPasscode = getEnvPasscode();
    if (envPasscode.length > 0) {
      if (!verifyEnvPasscode(password, envPasscode)) {
        res.status(401).json({ error: 'गलत एडमिन पासवर्ड।' });
        return;
      }
      res.json({ token: createSessionToken() });
      return;
    }

    const storedHash = getAdminCredentialHash();
    if (!storedHash) {
      res.status(409).json({ error: 'पहले एडमिन पासवर्ड सेटअप पूरा करें।' });
      return;
    }

    if (!verifyPassword(password, storedHash)) {
      res.status(401).json({ error: 'गलत एडमिन पासवर्ड।' });
      return;
    }

    res.json({ token: createSessionToken() });
  });

  // Protected Staff Bookings Management Routes
  app.get('/api/admin/bookings', requireAdminAuth, (_req, res) => {
    res.json({ bookings: listBookings() });
  });

  app.patch('/api/admin/bookings/:id', requireSameOriginJson, requireAdminAuth, async (req, res) => {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const status = req.body?.status as BookingStatus | undefined;
    if (!id || !['new', 'contacted', 'enrolled'].includes(status ?? '')) {
      res.status(400).json({ error: 'अमान्य बुकिंग स्टेटस।' });
      return;
    }
    const updated = await updateBookingStatus(id, status as BookingStatus);
    if (!updated) {
      res.status(404).json({ error: 'बुकिंग नहीं मिली।' });
      return;
    }
    res.json({ booking: updated });
  });

  app.delete('/api/admin/bookings/:id', requireSameOriginJson, requireAdminAuth, async (req, res) => {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    if (!id) {
      res.status(400).json({ error: 'अमान्य बुकिंग ID।' });
      return;
    }
    const removed = await deleteBooking(id);
    if (!removed) {
      res.status(404).json({ error: 'बुकिंग नहीं मिली।' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/sheets-config', requireAdminAuth, (_req, res) => {
    res.json({ config: getSheetsConfig() });
  });

  app.put('/api/admin/sheets-config', requireSameOriginJson, requireAdminAuth, async (req, res) => {
    const rawId = typeof req.body?.spreadsheetId === 'string' ? req.body.spreadsheetId.trim() : '';
    if (!rawId) {
      const cleared = await saveSheetsConfig({
        spreadsheetId: null,
        spreadsheetTitle: null,
        sheetName: null,
      });
      res.json({ config: cleared });
      return;
    }

    const parsedId = parseSpreadsheetId(rawId);
    if (!parsedId) {
      res.status(400).json({ error: 'अमान्य Google Sheet ID या URL।' });
      return;
    }

    const spreadsheetTitle =
      typeof req.body?.spreadsheetTitle === 'string'
        ? sanitizeText(req.body.spreadsheetTitle).slice(0, 120) || null
        : null;
    const sheetName =
      typeof req.body?.sheetName === 'string'
        ? sanitizeText(req.body.sheetName).slice(0, 80) || null
        : null;

    const saved = await saveSheetsConfig({
      spreadsheetId: parsedId,
      spreadsheetTitle,
      sheetName,
    });
    res.json({ config: saved });
  });

  app.post('/api/admin/bookings/mark-synced', requireSameOriginJson, requireAdminAuth, async (req, res) => {
    const rawIds: unknown = req.body?.ids;
    if (!Array.isArray(rawIds) || rawIds.length > 200) {
      res.status(400).json({ error: 'अमान्य बुकिंग सूची।' });
      return;
    }
    const ids = rawIds
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim());
    const updatedCount = await markBookingsSynced(ids);
    res.json({ updatedCount });
  });

  // Reject any unknown /api/* path with JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API एंडपॉइंट नहीं मिला।' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '1d',
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Digital Sarthi Academy server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
