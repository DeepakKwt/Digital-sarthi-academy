import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { BookingStatus, ValidatedBooking } from '../src/utils/bookingValidation.ts';

export interface StoredBooking extends ValidatedBooking {
  id: string;
  referenceId: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
  syncedToSheetAt?: string | null;
}

export interface SheetsConfig {
  spreadsheetId: string | null;
  spreadsheetTitle: string | null;
  sheetName: string | null;
  updatedAt: string | null;
}

interface StoreShape {
  adminCredentialHash: string | null;
  bookings: StoredBooking[];
  sheetsConfig: SheetsConfig;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'academy-store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration');
}

const DEFAULT_SHEETS_CONFIG: SheetsConfig = {
  spreadsheetId: null,
  spreadsheetTitle: null,
  sheetName: null,
  updatedAt: null,
};

const DEFAULT_STORE: StoreShape = {
  adminCredentialHash: null,
  bookings: [],
  sheetsConfig: { ...DEFAULT_SHEETS_CONFIG },
};

let writeQueue: Promise<void> = Promise.resolve();

function normalizeSheetsConfig(raw?: Partial<SheetsConfig> | null): SheetsConfig {
  return {
    spreadsheetId: typeof raw?.spreadsheetId === 'string' ? raw.spreadsheetId : null,
    spreadsheetTitle: typeof raw?.spreadsheetTitle === 'string' ? raw.spreadsheetTitle : null,
    sheetName: typeof raw?.sheetName === 'string' ? raw.sheetName : null,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : null,
  };
}

function ensureStoreFile(): StoreShape {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o750 });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
    return {
      adminCredentialHash: null,
      bookings: [],
      sheetsConfig: { ...DEFAULT_SHEETS_CONFIG },
    };
  }
  const raw = fs.readFileSync(STORE_PATH, 'utf8');
  const parsed = JSON.parse(raw) as Partial<StoreShape>;
  return {
    adminCredentialHash:
      typeof parsed.adminCredentialHash === 'string' ? parsed.adminCredentialHash : null,
    bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    sheetsConfig: normalizeSheetsConfig(parsed.sheetsConfig),
  };
}

function writeStoreAtomic(data: StoreShape): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o750 });
  }
  const tmpPath = path.resolve(
    DATA_DIR,
    `academy-store.${process.pid}.${Date.now()}.tmp`
  );
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp store path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
  fs.renameSync(tmpPath, STORE_PATH);
}

function enqueueMutation<T>(fn: (store: StoreShape) => T): Promise<T> {
  const resultPromise = writeQueue.then(() => {
    const store = ensureStoreFile();
    const result = fn(store);
    writeStoreAtomic(store);
    return result;
  });
  writeQueue = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}

export function getAdminCredentialHash(): string | null {
  return ensureStoreFile().adminCredentialHash;
}

export function claimAdminCredentialHash(hash: string): Promise<boolean> {
  return enqueueMutation((store) => {
    if (store.adminCredentialHash !== null) {
      return false;
    }
    store.adminCredentialHash = hash;
    return true;
  });
}

export function listBookings(): StoredBooking[] {
  const store = ensureStoreFile();
  return [...store.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createBooking(input: ValidatedBooking): Promise<StoredBooking> {
  return enqueueMutation((store) => {
    const now = new Date().toISOString();
    const year = new Date().getFullYear();
    const shortCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const record: StoredBooking = {
      id: crypto.randomUUID(),
      referenceId: `DSA-${year}-${shortCode}`,
      ...input,
      status: 'new',
      createdAt: now,
      updatedAt: now,
    };
    store.bookings.unshift(record);
    return record;
  });
}

export function updateBookingStatus(
  id: string,
  status: BookingStatus
): Promise<StoredBooking | null> {
  return enqueueMutation((store) => {
    const target = store.bookings.find((b) => b.id === id);
    if (!target) return null;
    target.status = status;
    target.updatedAt = new Date().toISOString();
    return { ...target };
  });
}

export function deleteBooking(id: string): Promise<boolean> {
  return enqueueMutation((store) => {
    const prevLen = store.bookings.length;
    store.bookings = store.bookings.filter((b) => b.id !== id);
    return store.bookings.length < prevLen;
  });
}

export function getSheetsConfig(): SheetsConfig {
  return ensureStoreFile().sheetsConfig;
}

export function saveSheetsConfig(input: {
  spreadsheetId: string | null;
  spreadsheetTitle: string | null;
  sheetName: string | null;
}): Promise<SheetsConfig> {
  return enqueueMutation((store) => {
    const next: SheetsConfig = {
      spreadsheetId: input.spreadsheetId,
      spreadsheetTitle: input.spreadsheetTitle,
      sheetName: input.sheetName,
      updatedAt: new Date().toISOString(),
    };
    store.sheetsConfig = next;
    return { ...next };
  });
}

export function markBookingsSynced(ids: string[]): Promise<number> {
  return enqueueMutation((store) => {
    const targetSet = new Set(ids);
    const now = new Date().toISOString();
    let count = 0;
    for (const booking of store.bookings) {
      if (targetSet.has(booking.id)) {
        booking.syncedToSheetAt = now;
        count += 1;
      }
    }
    return count;
  });
}
