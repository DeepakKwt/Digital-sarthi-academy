import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  LogOut,
  PlusCircle,
  RefreshCw,
  Table2,
  Unlink,
  UploadCloud,
} from 'lucide-react';
import type { BookingStatus } from '../utils/bookingValidation';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from '../utils/googleAuth';
import {
  SheetsApiError,
  appendLeadsToSheet,
  createLeadsSpreadsheet,
  fetchSheetValues,
  fetchSpreadsheetMeta,
  type SheetTabMeta,
} from '../utils/googleSheetsApi';
import {
  buildGoogleSheetEmbedUrl,
  buildGoogleSheetExternalUrl,
  parseSpreadsheetId,
} from '../utils/sheetsHelpers';
import {
  markFirestoreBookingsSynced,
  saveSheetsSettingsToFirestore,
} from '../lib/firestoreBookings';
import { useFirebaseAuth } from './FirebaseProvider';

export interface AdminBookingItem {
  id: string;
  referenceId: string;
  name: string;
  phone: string;
  village: string;
  course: string;
  batch: string;
  status: BookingStatus;
  createdAt: string;
  syncedToSheetAt?: string | null;
}

interface SheetsConfigState {
  spreadsheetId: string | null;
  spreadsheetTitle: string | null;
  sheetName: string | null;
  updatedAt: string | null;
}

interface GoogleSheetsLeadPanelProps {
  adminToken: string;
  bookings: AdminBookingItem[];
  onBookingsUpdated: () => Promise<void> | void;
}

type ConfirmDialogState =
  | { kind: 'create'; title: string }
  | {
      kind: 'sync';
      leads: AdminBookingItem[];
      spreadsheetId: string;
      spreadsheetTitle: string;
      sheetName: string;
    }
  | null;

export function GoogleSheetsLeadPanel({
  adminToken,
  bookings,
  onBookingsUpdated,
}: GoogleSheetsLeadPanelProps) {
  const { user: firebaseUser, isAdminUser } = useFirebaseAuth();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [savedConfig, setSavedConfig] = useState<SheetsConfigState>({
    spreadsheetId: null,
    spreadsheetTitle: null,
    sheetName: null,
    updatedAt: null,
  });
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [sheetInput, setSheetInput] = useState('');

  const [tabs, setTabs] = useState<SheetTabMeta[]>([]);
  const [activeTab, setActiveTab] = useState<string>('');
  const [sheetRows, setSheetRows] = useState<string[][]>([]);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'embed'>('table');
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(null);
  const [mutating, setMutating] = useState(false);

  const unsyncedBookings = useMemo(
    () => bookings.filter((b) => !b.syncedToSheetAt),
    [bookings]
  );

  const persistSheetsConfig = useCallback(
    async (next: {
      spreadsheetId: string | null;
      spreadsheetTitle: string | null;
      sheetName: string | null;
    }) => {
      const res = await fetch('/api/admin/sheets-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(next),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error || 'शीट सेटिंग सेव नहीं हो सकी।');
      }
      const data = (await res.json()) as { config: SheetsConfigState };
      setSavedConfig(data.config);
      if (
        firebaseUser &&
        isAdminUser &&
        next.spreadsheetId &&
        next.spreadsheetTitle &&
        next.sheetName
      ) {
        await saveSheetsSettingsToFirestore(firebaseUser.uid, {
          spreadsheetId: next.spreadsheetId,
          spreadsheetTitle: next.spreadsheetTitle,
          sheetName: next.sheetName,
        }).catch(() => undefined);
      }
      return data.config;
    },
    [adminToken, firebaseUser, isAdminUser]
  );

  const loadConfigFromServer = useCallback(async () => {
    setLoadingConfig(true);
    try {
      const res = await fetch('/api/admin/sheets-config', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { config: SheetsConfigState };
        setSavedConfig(data.config);
        if (data.config.spreadsheetId) {
          setSheetInput(buildGoogleSheetExternalUrl(data.config.spreadsheetId));
        }
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingConfig(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadConfigFromServer();
  }, [loadConfigFromServer]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleApiAuthFailure = useCallback((err: unknown): boolean => {
    if (err instanceof SheetsApiError && err.status === 401) {
      clearAccessToken();
      setGoogleToken(null);
      setNeedsAuth(true);
      setAuthNotice('Google सत्र समाप्त हो गया है। कृपया पुनः Sign in with Google करें।');
      return true;
    }
    return false;
  }, []);

  const loadLiveSheetData = useCallback(
    async (token: string, spreadsheetId: string, preferredTab?: string | null) => {
      setLoadingSheet(true);
      setSheetError(null);
      try {
        const meta = await fetchSpreadsheetMeta(token, spreadsheetId);
        setTabs(meta.sheets);
        const matchedTab =
          (preferredTab && meta.sheets.find((s) => s.title === preferredTab)?.title) ||
          meta.sheets[0]?.title ||
          '';
        setActiveTab(matchedTab);

        if (matchedTab) {
          const rows = await fetchSheetValues(token, spreadsheetId, matchedTab);
          setSheetRows(rows);
        } else {
          setSheetRows([]);
        }

        if (
          meta.title !== savedConfig.spreadsheetTitle ||
          (matchedTab && matchedTab !== savedConfig.sheetName)
        ) {
          await persistSheetsConfig({
            spreadsheetId,
            spreadsheetTitle: meta.title,
            sheetName: matchedTab || null,
          });
        }
      } catch (err) {
        if (!handleApiAuthFailure(err)) {
          setSheetError(
            err instanceof Error
              ? err.message
              : 'Google Sheet डेटा लोड करने में समस्या आई।'
          );
        }
      } finally {
        setLoadingSheet(false);
      }
    },
    [handleApiAuthFailure, persistSheetsConfig, savedConfig.sheetName, savedConfig.spreadsheetTitle]
  );

  useEffect(() => {
    if (!googleToken || !savedConfig.spreadsheetId) return;
    loadLiveSheetData(googleToken, savedConfig.spreadsheetId, savedConfig.sheetName);
  }, [googleToken, savedConfig.spreadsheetId]);

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setSheetError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setGoogleToken(result.accessToken);
        setNeedsAuth(false);
      }
    } catch {
      setAuthNotice(
        'Google साइन-इन रद्द या ब्लॉक हो गया। कृपया पॉप-अप अनुमति देकर पुनः प्रयास करें।'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logoutGoogle();
    setGoogleToken(null);
    setGoogleUser(null);
    setNeedsAuth(true);
    setSheetRows([]);
    setTabs([]);
  };

  const handleConnectExistingSheet = async (e: FormEvent) => {
    e.preventDefault();
    if (!googleToken) return;
    setSheetError(null);
    setActionSuccess(null);

    const parsedId = parseSpreadsheetId(sheetInput);
    if (!parsedId) {
      setSheetError(
        'कृपया मान्य Google Sheet URL (https://docs.google.com/spreadsheets/d/...) या Sheet ID दर्ज करें।'
      );
      return;
    }

    setLoadingSheet(true);
    try {
      const meta = await fetchSpreadsheetMeta(googleToken, parsedId);
      const firstTab = meta.sheets[0]?.title || null;
      await persistSheetsConfig({
        spreadsheetId: meta.spreadsheetId,
        spreadsheetTitle: meta.title,
        sheetName: firstTab,
      });
      setTabs(meta.sheets);
      setActiveTab(firstTab || '');
      if (firstTab) {
        const rows = await fetchSheetValues(googleToken, meta.spreadsheetId, firstTab);
        setSheetRows(rows);
      }
      setActionSuccess(`"${meta.title}" सफलतापूर्वक जुड़ गई है।`);
    } catch (err) {
      if (!handleApiAuthFailure(err)) {
        setSheetError(
          err instanceof Error ? err.message : 'Google Sheet से कनेक्ट नहीं हो सका।'
        );
      }
    } finally {
      setLoadingSheet(false);
    }
  };

  const handleTabChange = async (nextTab: string) => {
    if (!googleToken || !savedConfig.spreadsheetId || !nextTab) return;
    setActiveTab(nextTab);
    setLoadingSheet(true);
    setSheetError(null);
    try {
      const rows = await fetchSheetValues(googleToken, savedConfig.spreadsheetId, nextTab);
      setSheetRows(rows);
      await persistSheetsConfig({
        spreadsheetId: savedConfig.spreadsheetId,
        spreadsheetTitle: savedConfig.spreadsheetTitle,
        sheetName: nextTab,
      });
    } catch (err) {
      if (!handleApiAuthFailure(err)) {
        setSheetError('चुनी हुई शीट टैब का डेटा लोड नहीं हो सका।');
      }
    } finally {
      setLoadingSheet(false);
    }
  };

  const handleDisconnectSheet = async () => {
    setSheetError(null);
    setActionSuccess(null);
    await persistSheetsConfig({
      spreadsheetId: null,
      spreadsheetTitle: null,
      sheetName: null,
    });
    setSheetInput('');
    setTabs([]);
    setActiveTab('');
    setSheetRows([]);
  };

  const executeConfirmedAction = async () => {
    if (!confirmDialog || !googleToken) return;
    setMutating(true);
    setSheetError(null);
    setActionSuccess(null);

    try {
      if (confirmDialog.kind === 'create') {
        const created = await createLeadsSpreadsheet(googleToken, confirmDialog.title);
        await persistSheetsConfig({
          spreadsheetId: created.spreadsheetId,
          spreadsheetTitle: created.title,
          sheetName: created.sheetName,
        });
        setSheetInput(buildGoogleSheetExternalUrl(created.spreadsheetId));
        setTabs([{ sheetId: 0, title: created.sheetName }]);
        setActiveTab(created.sheetName);
        const rows = await fetchSheetValues(
          googleToken,
          created.spreadsheetId,
          created.sheetName
        );
        setSheetRows(rows);
        setConfirmDialog(null);
        setActionSuccess(`नई Google Sheet "${created.title}" तैयार हो गई है।`);
        return;
      }

      if (confirmDialog.kind === 'sync') {
        const appendedCount = await appendLeadsToSheet(
          googleToken,
          confirmDialog.spreadsheetId,
          confirmDialog.sheetName,
          confirmDialog.leads
        );

        await fetch('/api/admin/bookings/mark-synced', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            ids: confirmDialog.leads.map((lead) => lead.id),
          }),
        });

        if (firebaseUser && isAdminUser) {
          await markFirestoreBookingsSynced(
            confirmDialog.leads.map((lead) => lead.id),
            new Date().toISOString()
          ).catch(() => undefined);
        }

        await onBookingsUpdated();
        const rows = await fetchSheetValues(
          googleToken,
          confirmDialog.spreadsheetId,
          confirmDialog.sheetName
        );
        setSheetRows(rows);
        setConfirmDialog(null);
        setActionSuccess(
          `${appendedCount} लीड्स सफलतापूर्वक "${confirmDialog.spreadsheetTitle}" में सिंक हो गईं।`
        );
      }
    } catch (err) {
      setConfirmDialog(null);
      if (!handleApiAuthFailure(err)) {
        setSheetError(
          err instanceof Error ? err.message : 'Google Sheet अपडेट करने में त्रुटि आई।'
        );
      }
    } finally {
      setMutating(false);
    }
  };

  if (isCheckingAuth || loadingConfig) {
    return (
      <div className="py-10 text-center text-sm text-light-on-surface-variant">
        Google Sheets कनेक्शन की जाँच हो रही है...
      </div>
    );
  }

  if (needsAuth || !googleToken) {
    return (
      <div className="max-w-lg mx-auto py-4 flex flex-col gap-4 items-center text-center">
        <div className="w-12 h-12 rounded-xl bg-light-primary-container text-royal-blue flex items-center justify-center">
          <FileSpreadsheet className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-navy">
            Google Sheets से लीड्स कनेक्ट करें
          </h3>
          <p className="text-sm text-light-on-surface-variant mt-1">
            अपने Google खाते से साइन-इन करें ताकि आप नई Google Sheet बना सकें, लाइव शीट को यहाँ
            एम्बेड देख सकें और छात्रों की डेमो बुकिंग सीधे Google Sheets में सेव कर सकें।
          </p>
        </div>

        {authNotice && (
          <div
            role="status"
            className="w-full rounded-lg p-3 text-sm font-semibold bg-warm-cream border border-amber text-navy"
          >
            {authNotice}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isLoggingIn}
          className="gsi-material-button inline-flex items-center justify-center gap-3 px-5 py-2.5 rounded-full bg-white text-[#1F1F1F] border border-[#747775] hover:bg-[#F8FAFD] shadow-xs font-medium text-sm transition-colors disabled:opacity-60"
        >
          <span className="w-5 h-5 shrink-0 block" aria-hidden="true">
            <svg
              version="1.1"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 48 48"
              className="block w-full h-full"
            >
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
              <path fill="none" d="M0 0h48v48H0z" />
            </svg>
          </span>
          <span>{isLoggingIn ? 'साइन-इन हो रहा है...' : 'Sign in with Google'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Connected Google Account Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-ice-blue border border-light-outline-variant rounded-xl px-4 py-3">
        <div className="flex items-center gap-2.5 text-sm">
          <CheckCircle2 className="w-4 h-4 text-whatsapp shrink-0" aria-hidden="true" />
          <span className="text-navy font-semibold">
            Google खाता जुड़ा है:{' '}
            <strong className="font-numeric">
              {googleUser?.email || googleUser?.displayName || 'Connected'}
            </strong>
          </span>
        </div>
        <button
          type="button"
          onClick={handleGoogleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-light-outline-variant text-xs font-bold text-navy hover:bg-light-primary-container transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Google साइन आउट</span>
        </button>
      </div>

      {/* Confirmation Dialog for Mutating Google Sheets Operations */}
      {confirmDialog && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="sheets-confirm-title"
          className="rounded-xl border-2 border-amber bg-warm-cream p-4 flex flex-col gap-3"
        >
          <h4 id="sheets-confirm-title" className="font-bold text-base text-navy">
            {confirmDialog.kind === 'create'
              ? 'नई Google Sheet बनाने की पुष्टि करें'
              : 'Google Sheet में लीड्स अपडेट करने की पुष्टि करें'}
          </h4>
          {confirmDialog.kind === 'create' ? (
            <p className="text-sm text-navy">
              क्या आप अपने Google खाते में{' '}
              <strong>"{confirmDialog.title}"</strong> नाम की एक नई स्प्रेडशीट बनाना चाहते हैं?
              इसमें लीड कॉलम हेडर (रेफ़रेंस ID, नाम, मोबाइल, गाँव, कोर्स, बैच, स्टेटस, समय) जोड़े
              जाएँगे।
            </p>
          ) : (
            <div className="text-sm text-navy flex flex-col gap-1.5">
              <p>
                यह कार्रवाई{' '}
                <strong>
                  {confirmDialog.spreadsheetTitle} ({confirmDialog.sheetName})
                </strong>{' '}
                में <strong>{confirmDialog.leads.length}</strong> छात्र लीड पंक्तियाँ जोड़ेगी:
              </p>
              <p className="text-xs text-light-on-surface-variant">
                छात्र:{' '}
                {confirmDialog.leads
                  .slice(0, 4)
                  .map((l) => l.name)
                  .join(', ')}
                {confirmDialog.leads.length > 4
                  ? ` और ${confirmDialog.leads.length - 4} अन्य`
                  : ''}
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={mutating}
              onClick={executeConfirmedAction}
              className="px-4 py-2 rounded-md bg-navy text-white text-xs font-bold hover:bg-royal-blue transition-colors disabled:opacity-60"
            >
              {mutating ? 'अपडेट हो रहा है...' : 'हाँ, पुष्टि करें'}
            </button>
            <button
              type="button"
              disabled={mutating}
              onClick={() => setConfirmDialog(null)}
              className="px-4 py-2 rounded-md bg-white border border-light-outline-variant text-xs font-bold text-navy hover:bg-ice-blue transition-colors"
            >
              रद्द करें
            </button>
          </div>
        </div>
      )}

      {sheetError && (
        <div
          role="status"
          className="rounded-lg p-3 text-sm font-semibold bg-warm-cream border border-amber text-navy"
        >
          {sheetError}
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="rounded-lg p-3 text-sm font-semibold bg-emerald-50 border border-whatsapp text-whatsapp"
        >
          {actionSuccess}
        </div>
      )}

      {/* Connect or Create Google Sheet */}
      <div className="bg-white rounded-xl border border-light-outline-variant p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-sm text-navy">
              कनेक्टेड Google Sheet (लीड कलेक्टर)
            </h4>
            <p className="text-xs text-light-on-surface-variant">
              नई लीड्स शीट बनाएँ या अपनी मौजूदा Google Sheet का लिंक/ID पेस्ट करें।
            </p>
          </div>
          <button
            type="button"
            disabled={mutating || loadingSheet}
            onClick={() =>
              setConfirmDialog({
                kind: 'create',
                title: 'Digital Sarthi Academy — Student Leads',
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-yellow text-navy text-xs font-bold hover:bg-amber transition-colors disabled:opacity-60"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>नई Leads Sheet बनाएँ</span>
          </button>
        </div>

        <form onSubmit={handleConnectExistingSheet} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={sheetInput}
            onChange={(e) => setSheetInput(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/... या Sheet ID"
            aria-label="Google Sheet URL या ID"
            className="flex-1 rounded-md border border-light-outline-variant px-3 py-2 text-sm text-navy focus:border-royal-blue focus:outline-none"
          />
          <button
            type="submit"
            disabled={loadingSheet}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-royal-blue text-white text-xs font-bold hover:bg-navy transition-colors disabled:opacity-60"
          >
            <Link2 className="w-4 h-4" aria-hidden="true" />
            <span>शीट जोड़ें</span>
          </button>
        </form>
      </div>

      {/* Active Sheet Controls + Sync + Embedded View */}
      {savedConfig.spreadsheetId ? (
        <div className="flex flex-col gap-4">
          <div className="bg-ice-blue rounded-xl border border-light-outline-variant p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-base text-navy">
                  {savedConfig.spreadsheetTitle || 'Connected Google Sheet'}
                </span>
                <a
                  href={buildGoogleSheetExternalUrl(savedConfig.spreadsheetId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-royal-blue hover:underline"
                >
                  <span>Google Sheets में खोलें</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
              <p className="text-xs text-light-on-surface-variant">
                लंबित लीड्स: <strong className="text-navy">{unsyncedBookings.length}</strong> / कुल{' '}
                <strong className="text-navy">{bookings.length}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {tabs.length > 0 && (
                <select
                  aria-label="Google Sheet टैब चुनें"
                  value={activeTab}
                  onChange={(e) => handleTabChange(e.target.value)}
                  className="rounded-md border border-light-outline-variant bg-white px-3 py-1.5 text-xs font-bold text-navy focus:border-royal-blue focus:outline-none"
                >
                  {tabs.map((tab) => (
                    <option key={tab.sheetId} value={tab.title}>
                      टैब: {tab.title}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                disabled={
                  !activeTab ||
                  mutating ||
                  (unsyncedBookings.length === 0 && bookings.length === 0)
                }
                onClick={() => {
                  const targetLeads =
                    unsyncedBookings.length > 0 ? unsyncedBookings : bookings;
                  if (!savedConfig.spreadsheetId || !activeTab || targetLeads.length === 0) {
                    return;
                  }
                  setConfirmDialog({
                    kind: 'sync',
                    leads: targetLeads,
                    spreadsheetId: savedConfig.spreadsheetId,
                    spreadsheetTitle:
                      savedConfig.spreadsheetTitle || 'Connected Google Sheet',
                    sheetName: activeTab,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-whatsapp text-white text-xs font-bold hover:opacity-95 transition-opacity disabled:opacity-50"
              >
                <UploadCloud className="w-4 h-4" aria-hidden="true" />
                <span>
                  {unsyncedBookings.length > 0
                    ? `${unsyncedBookings.length} नई लीड्स सिंक करें`
                    : 'सभी लीड्स सिंक करें'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  savedConfig.spreadsheetId &&
                  googleToken &&
                  loadLiveSheetData(googleToken, savedConfig.spreadsheetId, activeTab)
                }
                aria-label="शीट डेटा रिफ्रेश करें"
                className="p-2 rounded-md bg-white border border-light-outline-variant text-navy hover:bg-light-primary-container transition-colors"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleDisconnectSheet}
                aria-label="शीट लिंक हटाएँ"
                className="p-2 rounded-md bg-white border border-light-outline-variant text-light-on-surface-variant hover:text-red-600 transition-colors"
              >
                <Unlink className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Toggle between Live API Table & Embedded Google Sheet Frame */}
          <div className="flex items-center gap-2" role="tablist" aria-label="शीट व्यू मोड">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-bold transition-colors ${
                viewMode === 'table'
                  ? 'bg-royal-blue text-white'
                  : 'bg-ice-blue text-navy border border-light-outline-variant hover:bg-light-primary-container'
              }`}
            >
              <Table2 className="w-4 h-4" aria-hidden="true" />
              <span>लाइव शीट डेटा</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'embed'}
              onClick={() => setViewMode('embed')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-bold transition-colors ${
                viewMode === 'embed'
                  ? 'bg-royal-blue text-white'
                  : 'bg-ice-blue text-navy border border-light-outline-variant hover:bg-light-primary-container'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              <span>एम्बेडेड Google Sheet</span>
            </button>
          </div>

          {viewMode === 'embed' ? (
            <div className="rounded-xl overflow-hidden border border-light-outline-variant bg-white">
              <iframe
                title="Digital Sarthi Academy Embedded Google Sheet"
                src={buildGoogleSheetEmbedUrl(savedConfig.spreadsheetId)}
                className="w-full h-[440px] border-0"
                loading="lazy"
              />
            </div>
          ) : loadingSheet ? (
            <div className="rounded-xl border border-light-outline-variant p-6 bg-white flex flex-col gap-3 animate-pulse">
              <div className="h-4 bg-ice-blue rounded w-1/3" />
              <div className="h-8 bg-ice-blue rounded w-full" />
              <div className="h-8 bg-ice-blue rounded w-full" />
            </div>
          ) : sheetRows.length === 0 ? (
            <div className="rounded-xl border border-light-outline-variant p-8 bg-ice-blue text-center">
              <p className="font-semibold text-sm text-navy">
                चुनी गई शीट टैब में अभी कोई पंक्ति नहीं है। ऊपर दिए बटन से लीड्स सिंक करें।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-light-outline-variant bg-white">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-navy text-white">
                    {sheetRows[0].map((header, idx) => (
                      <th key={idx} className="px-3 py-2.5 font-bold whitespace-nowrap">
                        {header || `Column ${idx + 1}`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {sheetRows.slice(1).length === 0 ? (
                    <tr>
                      <td
                        colSpan={Math.max(1, sheetRows[0].length)}
                        className="px-4 py-6 text-center text-light-on-surface-variant"
                      >
                        हेडर तैयार है — अभी कोई लीड पंक्ति नहीं जुड़ी है।
                      </td>
                    </tr>
                  ) : (
                    sheetRows.slice(1).map((row, rowIdx) => (
                      <tr key={rowIdx} className="hover:bg-ice-blue/60">
                        {sheetRows[0].map((_, colIdx) => (
                          <td
                            key={colIdx}
                            className="px-3 py-2 text-navy whitespace-nowrap font-medium"
                          >
                            {row[colIdx] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-light-outline-variant bg-ice-blue p-6 text-center">
          <p className="text-sm font-semibold text-navy">
            अभी कोई Google Sheet लिंक नहीं है। ऊपर "नई Leads Sheet बनाएँ" क्लिक करें या किसी मौजूदा
            Google Sheet का URL पेस्ट करें।
          </p>
        </div>
      )}
    </div>
  );
}
