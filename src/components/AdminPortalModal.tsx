import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  LogOut,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { BookingStatus } from '../utils/bookingValidation';
import {
  deleteFirestoreBooking,
  subscribeAdminFirestoreBookings,
  updateFirestoreBookingStatus,
} from '../lib/firestoreBookings';
import { useFirebaseAuth } from './FirebaseProvider';
import { GoogleSheetsLeadPanel, type AdminBookingItem } from './GoogleSheetsLeadPanel';

interface AdminStatusResponse {
  configured: boolean;
  needsBootstrap: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
}

interface AdminPortalModalProps {
  open: boolean;
  initialTab?: 'bookings' | 'sheets';
  onClose: () => void;
}

const STATUS_LABELS: Record<BookingStatus, string> = {
  new: 'नया',
  contacted: 'संपर्क किया गया',
  enrolled: 'एडमिशन कन्फर्म',
};

const STATUS_STYLES: Record<BookingStatus, string> = {
  new: 'bg-warm-cream border border-amber text-navy',
  contacted: 'bg-light-primary-container border border-royal-blue text-navy',
  enrolled: 'bg-emerald-50 border border-whatsapp text-whatsapp',
};

export function AdminPortalModal({
  open,
  initialTab = 'bookings',
  onClose,
}: AdminPortalModalProps) {
  const { authReady, user, isAdminUser } = useFirebaseAuth();
  const [token, setToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'bookings' | 'sheets'>(initialTab);
  const [statusInfo, setStatusInfo] = useState<AdminStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [bookings, setBookings] = useState<AdminBookingItem[]>([]);
  const [firestoreBookings, setFirestoreBookings] = useState<AdminBookingItem[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | BookingStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  const fetchAdminStatus = useCallback(async () => {
    setLoadingStatus(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/status');
      if (!res.ok) throw new Error('status failed');
      const data = (await res.json()) as AdminStatusResponse;
      setStatusInfo(data);
    } catch {
      setAuthError('सर्वर से स्थिति लोड नहीं हो सकी।');
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  const fetchBookings = useCallback(async (authToken: string) => {
    setLoadingBookings(true);
    setBookingsError(null);
    try {
      const res = await fetch('/api/admin/bookings', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('सत्र समाप्त हो गया है। कृपया पुनः लॉगिन करें।');
        return;
      }
      if (!res.ok) throw new Error('fetch bookings failed');
      const data = (await res.json()) as { bookings: AdminBookingItem[] };
      setBookings(data.bookings ?? []);
    } catch {
      setBookingsError('बुकिंग सूची लोड करने में समस्या आई।');
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    if (!token) {
      fetchAdminStatus();
    } else {
      fetchBookings(token);
    }
  }, [open, token, fetchAdminStatus, fetchBookings]);

  useEffect(() => {
    if (!open || !authReady || !user || !isAdminUser) {
      setFirestoreBookings([]);
      return;
    }
    const unsubscribe = subscribeAdminFirestoreBookings((items) => {
      setFirestoreBookings(items);
    });
    return unsubscribe;
  }, [open, authReady, user, isAdminUser]);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    if (password.trim().length < 8) {
      setAuthError('पासवर्ड कम से कम 8 अक्षरों का रखें।');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('दोनों पासवर्ड एक जैसे होने चाहिए।');
      return;
    }

    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'पासवर्ड सेट नहीं हो सका।');
        await fetchAdminStatus();
        return;
      }
      setPassword('');
      setConfirmPassword('');
      setToken(data.token);
    } catch {
      setAuthError('नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setAuthError('कृपया एडमिन पासवर्ड दर्ज करें।');
      return;
    }
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'गलत पासवर्ड।');
        return;
      }
      setPassword('');
      setToken(data.token);
    } catch {
      setAuthError('सर्वर से कनेक्ट नहीं हो सका।');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: BookingStatus) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as { booking: AdminBookingItem };
      setBookings((prev) => prev.map((b) => (b.id === id ? data.booking : b)));
      if (user && isAdminUser) {
        await updateFirestoreBookingStatus(id, nextStatus).catch(() => undefined);
      }
    } catch {
      setBookingsError('स्टेटस अपडेट नहीं हो सका।');
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (!res.ok) return;
      setPendingDeleteId(null);
      setBookings((prev) => prev.filter((b) => b.id !== id));
      if (user && isAdminUser) {
        await deleteFirestoreBooking(id).catch(() => undefined);
      }
    } catch {
      setBookingsError('बुकिंग हटाई नहीं जा सकी।');
    }
  };

  const mergedBookings = useMemo(() => {
    const map = new Map<string, AdminBookingItem>();
    for (const item of firestoreBookings) {
      map.set(item.id, item);
    }
    for (const item of bookings) {
      map.set(item.id, item);
    }
    return Array.from(map.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [bookings, firestoreBookings]);

  const counts = useMemo(() => {
    return {
      all: mergedBookings.length,
      new: mergedBookings.filter((b) => b.status === 'new').length,
      contacted: mergedBookings.filter((b) => b.status === 'contacted').length,
      enrolled: mergedBookings.filter((b) => b.status === 'enrolled').length,
    };
  }, [mergedBookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedBookings.filter((b) => {
      if (filterStatus !== 'all' && b.status !== filterStatus) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.phone.includes(q) ||
        b.village.toLowerCase().includes(q) ||
        b.course.toLowerCase().includes(q) ||
        b.referenceId.toLowerCase().includes(q)
      );
    });
  }, [mergedBookings, filterStatus, searchQuery]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-portal-title"
      className="fixed inset-0 z-50 bg-navy/70 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-light-outline-variant shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="bg-navy text-white px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-yellow shrink-0" aria-hidden="true" />
            <h2 id="admin-portal-title" className="font-bold text-lg text-white">
              स्टाफ एडमिन पोर्टल — डेमो बुकिंग प्रबंधन
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {token && (
              <button
                type="button"
                onClick={() => {
                  setToken(null);
                  setBookings([]);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>लॉग आउट</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="एडमिन पोर्टल बंद करें"
              className="w-9 h-9 rounded-md bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {!token ? (
            <div className="max-w-md mx-auto py-4">
              {loadingStatus ? (
                <p className="text-center text-sm text-light-on-surface-variant">
                  स्थिति जाँची जा रही है...
                </p>
              ) : statusInfo?.needsBootstrap ? (
                <form onSubmit={handleBootstrap} className="flex flex-col gap-4">
                  <div className="bg-warm-cream border border-amber rounded-xl p-4 text-sm text-navy">
                    <p className="font-bold mb-1">प्रथम-बार स्टाफ पासवर्ड सेटअप</p>
                    <p className="text-light-on-surface-variant">
                      अभी कोई एडमिन पासवर्ड सेट नहीं है। कृपया आगे बढ़ने के लिए अपना सुरक्षित
                      स्टाफ पासवर्ड चुनें (कम से कम 8 अक्षर)।
                    </p>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="font-bold text-sm text-navy">नया एडमिन पासवर्ड *</span>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="कम से कम 8 अक्षर"
                      className="w-full rounded-md border border-light-outline-variant px-4 py-2.5 text-sm text-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-bold text-sm text-navy">पासवर्ड की पुष्टि करें *</span>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="पासवर्ड दोबारा लिखें"
                      className="w-full rounded-md border border-light-outline-variant px-4 py-2.5 text-sm text-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue focus:outline-none"
                    />
                  </label>

                  {authError && (
                    <div
                      role="status"
                      className="rounded-lg p-3 text-sm font-semibold bg-warm-cream border border-amber text-navy"
                    >
                      {authError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-md bg-navy text-white font-bold text-sm hover:bg-royal-blue transition-colors disabled:opacity-60"
                  >
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    <span>{authSubmitting ? 'सेट हो रहा है...' : 'एडमिन पासवर्ड सेट करें'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="flex flex-col gap-4">
                  <div className="bg-ice-blue border border-light-outline-variant rounded-xl p-4 text-sm text-navy">
                    <p className="font-bold mb-1">स्टाफ लॉगिन</p>
                    <p className="text-light-on-surface-variant">
                      छात्रों की डेमो बुकिंग सूची देखने और अपडेट करने के लिए स्टाफ पासवर्ड दर्ज
                      करें।
                    </p>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="font-bold text-sm text-navy">एडमिन पासवर्ड *</span>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="एडमिन पासवर्ड लिखें"
                      className="w-full rounded-md border border-light-outline-variant px-4 py-2.5 text-sm text-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue focus:outline-none"
                    />
                  </label>

                  {authError && (
                    <div
                      role="status"
                      className="rounded-lg p-3 text-sm font-semibold bg-warm-cream border border-amber text-navy"
                    >
                      {authError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-md bg-yellow text-navy font-bold text-sm hover:bg-amber transition-colors disabled:opacity-60"
                  >
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    <span>{authSubmitting ? 'जाँच हो रही है...' : 'लॉगिन करें'}</span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Portal Section Tabs */}
              <div
                className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3"
                role="tablist"
                aria-label="एडमिन पोर्टल अनुभाग"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'bookings'}
                  onClick={() => setActiveTab('bookings')}
                  className={`px-4 py-2 rounded-md text-xs font-bold transition-colors ${
                    activeTab === 'bookings'
                      ? 'bg-navy text-white'
                      : 'bg-ice-blue text-navy border border-light-outline-variant hover:bg-light-primary-container'
                  }`}
                >
                  डेमो बुकिंग सूची ({counts.all})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'sheets'}
                  onClick={() => setActiveTab('sheets')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-bold transition-colors ${
                    activeTab === 'sheets'
                      ? 'bg-whatsapp text-white'
                      : 'bg-ice-blue text-navy border border-light-outline-variant hover:bg-light-primary-container'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                  <span>Google Sheets लीड्स & एम्बेड</span>
                </button>
              </div>

              {activeTab === 'sheets' ? (
                <GoogleSheetsLeadPanel
                  adminToken={token}
                  bookings={mergedBookings}
                  onBookingsUpdated={() => fetchBookings(token)}
                />
              ) : (
                <>
                  {/* Summary Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-ice-blue border border-light-outline-variant rounded-xl p-3">
                      <span className="text-xs font-semibold text-light-on-surface-variant block">
                        कुल बुकिंग
                      </span>
                      <span className="font-numeric font-bold text-2xl text-navy tabular-nums">
                        {counts.all}
                      </span>
                    </div>
                    <div className="bg-warm-cream border border-amber rounded-xl p-3">
                      <span className="text-xs font-semibold text-light-on-surface-variant block">
                        नई पूछताछ
                      </span>
                      <span className="font-numeric font-bold text-2xl text-navy tabular-nums">
                        {counts.new}
                      </span>
                    </div>
                    <div className="bg-light-primary-container border border-royal-blue rounded-xl p-3">
                      <span className="text-xs font-semibold text-light-on-surface-variant block">
                        संपर्क किया गया
                      </span>
                      <span className="font-numeric font-bold text-2xl text-navy tabular-nums">
                        {counts.contacted}
                      </span>
                    </div>
                    <div className="bg-emerald-50 border border-whatsapp rounded-xl p-3">
                      <span className="text-xs font-semibold text-light-on-surface-variant block">
                        एडमिशन कन्फर्म
                      </span>
                      <span className="font-numeric font-bold text-2xl text-whatsapp tabular-nums">
                        {counts.enrolled}
                      </span>
                    </div>
                  </div>

              {/* Filter & Search Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="बुकिंग स्थिति फ़िल्टर">
                  {(
                    [
                      { id: 'all', label: 'सभी' },
                      { id: 'new', label: 'नया' },
                      { id: 'contacted', label: 'संपर्क किया' },
                      { id: 'enrolled', label: 'कन्फर्म' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={filterStatus === tab.id}
                      onClick={() => setFilterStatus(tab.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                        filterStatus === tab.id
                          ? 'bg-royal-blue text-white'
                          : 'bg-ice-blue text-navy border border-light-outline-variant hover:bg-light-primary-container'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64">
                    <Search
                      className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="नाम, मोबाइल, गाँव खोजें..."
                      aria-label="बुकिंग खोजें"
                      className="w-full rounded-md border border-light-outline-variant pl-9 pr-3 py-2 text-sm text-navy focus:border-royal-blue focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchBookings(token)}
                    aria-label="बुकिंग सूची रिफ्रेश करें"
                    className="p-2 rounded-md border border-light-outline-variant text-navy hover:bg-ice-blue transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {bookingsError && (
                <div
                  role="status"
                  className="rounded-lg p-3 text-sm font-semibold bg-warm-cream border border-amber text-navy"
                >
                  {bookingsError}
                </div>
              )}

              {loadingBookings ? (
                <p className="text-center py-8 text-sm text-light-on-surface-variant">
                  बुकिंग लोड हो रही हैं...
                </p>
              ) : filteredBookings.length === 0 ? (
                <div className="text-center py-10 bg-ice-blue rounded-xl border border-light-outline-variant">
                  <CheckCircle2
                    className="w-8 h-8 text-royal-blue mx-auto mb-2"
                    aria-hidden="true"
                  />
                  <p className="font-semibold text-navy text-sm">
                    अभी इस फ़िल्टर में कोई बुकिंग उपलब्ध नहीं है।
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {filteredBookings.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-xl border border-light-outline-variant p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-numeric font-bold text-xs text-royal-blue tabular-nums">
                            {item.referenceId}
                          </span>
                          <span className="text-light-outline" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${STATUS_STYLES[item.status]}`}
                          >
                            {STATUS_LABELS[item.status]}
                          </span>
                          {item.syncedToSheetAt && (
                            <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-50 border border-whatsapp text-whatsapp">
                              Sheet सिंक
                            </span>
                          )}
                        </div>
                        <p className="font-bold text-base text-navy">
                          {item.name}{' '}
                          <span className="font-numeric font-semibold text-sm text-light-on-surface-variant tabular-nums">
                            ({item.phone})
                          </span>
                        </p>
                        <p className="text-sm text-light-on-surface-variant">
                          गाँव: <strong className="text-navy">{item.village}</strong> · कोर्स:{' '}
                          <strong className="text-navy">{item.course}</strong> · बैच:{' '}
                          <strong className="text-navy">{item.batch}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label={`${item.name} का स्टेटस बदलें`}
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(item.id, e.target.value as BookingStatus)
                          }
                          className="rounded-md border border-light-outline-variant bg-white px-3 py-1.5 text-xs font-bold text-navy focus:border-royal-blue focus:outline-none"
                        >
                          <option value="new">नया</option>
                          <option value="contacted">संपर्क किया गया</option>
                          <option value="enrolled">एडमिशन कन्फर्म</option>
                        </select>

                        <a
                          href={`https://wa.me/91${item.phone}?text=${encodeURIComponent(
                            `नमस्ते ${item.name}, Digital Sarthi Academy (पोटमदगा, दुलमी) में आपकी ${item.course} डेमो क्लास (${item.batch}) की बुकिंग (${item.referenceId}) प्राप्त हुई है।`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-whatsapp text-white text-xs font-bold hover:opacity-95 transition-opacity"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>

                        {pendingDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="px-2.5 py-1.5 rounded-md bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                            >
                              हटाएँ
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="px-2 py-1.5 rounded-md border border-light-outline-variant text-xs font-semibold text-navy"
                            >
                              रद्द
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(item.id)}
                            aria-label={`${item.name} की बुकिंग हटाएँ`}
                            className="p-1.5 rounded-md border border-light-outline-variant text-light-on-surface-variant hover:text-red-600 hover:border-red-300 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
