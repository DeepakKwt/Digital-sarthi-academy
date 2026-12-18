import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  ALL_BOOKING_COURSES,
  BATCH_TIMINGS,
  PHONE_NUMBER,
  PHONE_TEL,
  buildWhatsAppUrl,
} from '../data/academyData';
import {
  formatWhatsAppBookingMessage,
  validateBookingInput,
} from '../utils/bookingValidation';
import { saveBookingToFirestore } from '../lib/firestoreBookings';
import { AdminPortalModal } from './AdminPortalModal';
import { useFirebaseAuth } from './FirebaseProvider';

interface BookingRecord {
  id?: string;
  referenceId?: string;
  name: string;
  phone: string;
  village: string;
  course: string;
  batch: string;
  createdAt?: string;
}

const STORAGE_KEY = 'dsa_demo_booking_v1';

interface BookingAndFooterProps {
  selectedCourse: string;
  onChangeCourse: (val: string) => void;
  selectedBatch: string;
  onChangeBatch: (val: string) => void;
}

export function BookingAndFooter({
  selectedCourse,
  onChangeCourse,
  selectedBatch,
  onChangeBatch,
}: BookingAndFooterProps) {
  const { user } = useFirebaseAuth();
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentVillage, setStudentVillage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<'bookings' | 'sheets'>('bookings');
  const [savedBooking, setSavedBooking] = useState<BookingRecord | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as BookingRecord) : null;
    } catch {
      return null;
    }
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (copied) {
      const timer = window.setTimeout(() => setCopied(false), 2000);
      return () => window.clearTimeout(timer);
    }
  }, [copied]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateBookingInput({
      name: studentName,
      phone: studentPhone,
      village: studentVillage,
      course: selectedCourse,
      batch: selectedBatch,
    });

    if (!validation.ok) {
      setErrorMsg(validation.error);
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.data),
      });

      const payload = (await response.json()) as {
        booking?: BookingRecord;
        error?: string;
      };

      if (!response.ok || !payload.booking) {
        setErrorMsg(
          payload.error || 'बुकिंग सबमिट करने में समस्या आई। कृपया पुनः प्रयास करें।'
        );
        return;
      }

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload.booking));
      } catch {
        // Ignore storage quota errors
      }

      if (user?.emailVerified && payload.booking.id && payload.booking.referenceId) {
        try {
          await saveBookingToFirestore(
            {
              id: payload.booking.id,
              referenceId: payload.booking.referenceId,
              ...validation.data,
            },
            user.uid
          );
        } catch {
          // Non-blocking Firestore mirror; primary server booking already succeeded
        }
      }

      setSavedBooking(payload.booking);
    } catch {
      setErrorMsg('सर्वर से संपर्क नहीं हो पाया। कृपया नेटवर्क जाँचकर पुनः प्रयास करें।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!savedBooking) return;
    try {
      await navigator.clipboard.writeText(formatWhatsAppBookingMessage(savedBooking));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const mobileWhatsAppUrl = buildWhatsAppUrl(
    'नमस्ते, मुझे Digital Sarthi Academy में एडमिशन बुक करना है।'
  );

  return (
    <>
      {/* 9. Interactive Free Demo & Seat Booking Form */}
      <section id="booking" className="bg-white py-14 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-[26px] leading-[36px] lg:text-[34px] lg:leading-[44px] font-bold text-navy text-balance">
              फ्री डेमो क्लास / एडमिशन बुक करें
            </h2>
            <p className="text-[17px] leading-[28px] text-light-on-surface-variant mt-2">
              नीचे फॉर्म भरें — आपकी बुकिंग सुरक्षित रूप से दर्ज होगी और तुरंत WhatsApp पर
              कन्फर्म कर सकेंगे।
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Contact & Google Map */}
            <div className="lg:col-span-5 flex flex-col gap-4 bg-ice-blue rounded-2xl border border-light-outline-variant p-6">
              <h3 className="text-[20px] leading-[28px] font-bold text-navy">संपर्क एवं पता</h3>
              <div className="flex flex-col gap-2 text-[15px] text-navy">
                <p className="flex items-start gap-2">
                  <MapPin className="w-5 h-5 text-royal-blue shrink-0 mt-0.5" aria-hidden="true" />
                  <span>पोटमदगा, पोस्ट ऑफिस के सामने, दुलमी, रामगढ़, झारखंड – 825101</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-5 h-5 text-royal-blue shrink-0" aria-hidden="true" />
                  <a
                    href={PHONE_TEL}
                    className="font-numeric font-bold text-navy hover:text-royal-blue tabular-nums"
                  >
                    {PHONE_NUMBER}
                  </a>
                </p>
              </div>
              <div className="rounded-xl overflow-hidden border border-light-outline-variant bg-white">
                <iframe
                  title="Digital Sarthi Academy Potamdaga Dulmi Ramgarh Map"
                  src="https://maps.google.com/maps?q=Potamdaga,%20Dulmi,%20Ramgarh,%20Jharkhand%20825101&t=&z=13&ie=UTF8&iwloc=&output=embed"
                  className="w-full h-64 border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>

            {/* Right: Interactive Booking Form */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-light-outline-variant p-6 shadow-sm">
              <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1">
                    <span className="font-bold text-[15px] text-navy">छात्र का नाम *</span>
                    <input
                      id="student-name"
                      name="studentName"
                      type="text"
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="अपना पूरा नाम लिखें"
                      className="w-full rounded-md border border-light-outline-variant bg-white px-4 py-3 text-[15px] text-navy placeholder:text-light-outline focus:border-royal-blue focus:ring-2 focus:ring-royal-blue focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-bold text-[15px] text-navy">
                      मोबाइल / WhatsApp नंबर *
                    </span>
                    <input
                      id="student-phone"
                      name="studentPhone"
                      type="tel"
                      inputMode="numeric"
                      required
                      value={studentPhone}
                      onChange={(e) => setStudentPhone(e.target.value)}
                      placeholder="10 अंकों का मोबाइल नंबर"
                      className="w-full rounded-md border border-light-outline-variant bg-white px-4 py-3 text-[15px] font-numeric tabular-nums text-navy placeholder:text-light-outline focus:border-royal-blue focus:ring-2 focus:ring-royal-blue focus:outline-none"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-bold text-[15px] text-navy">गाँव / क्षेत्र का नाम *</span>
                  <input
                    id="student-village"
                    name="studentVillage"
                    type="text"
                    required
                    value={studentVillage}
                    onChange={(e) => setStudentVillage(e.target.value)}
                    placeholder="जैसे: पोटमदगा, दुलमी, सिरु, आदि"
                    className="w-full rounded-md border border-light-outline-variant bg-white px-4 py-3 text-[15px] text-navy placeholder:text-light-outline focus:border-royal-blue focus:ring-2 focus:ring-royal-blue focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1">
                    <span className="font-bold text-[15px] text-navy">
                      पसंदीदा कोर्स / कॉम्बो चुनें *
                    </span>
                    <select
                      id="student-course"
                      name="studentCourse"
                      required
                      value={selectedCourse}
                      onChange={(e) => onChangeCourse(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-white px-4 py-3 text-[15px] text-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue focus:outline-none"
                    >
                      <option value="">-- कोर्स या कॉम्बो चुनें --</option>
                      {ALL_BOOKING_COURSES.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-bold text-[15px] text-navy">
                      सुविधाजनक बैच टाइमिंग *
                    </span>
                    <select
                      id="student-batch"
                      name="studentBatch"
                      required
                      value={selectedBatch}
                      onChange={(e) => onChangeBatch(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-white px-4 py-3 text-[15px] text-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue focus:outline-none"
                    >
                      <option value="">-- बैच टाइमिंग चुनें --</option>
                      {BATCH_TIMINGS.map((slot) => (
                        <option key={slot.id} value={slot.bookingValue}>
                          {slot.bookingValue}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {errorMsg && (
                  <div
                    role="status"
                    className="rounded-xl p-4 text-[15px] font-semibold bg-warm-cream border border-amber text-navy"
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-4 px-6 rounded-md bg-yellow text-navy font-bold text-[15px] shadow-sm hover:bg-amber transition-colors duration-150 disabled:opacity-60"
                >
                  <Send className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'बुकिंग सेव हो रही है...'
                      : 'WhatsApp पर फ्री डेमो क्लास बुक करें'}
                  </span>
                </button>
              </form>

              {savedBooking && (
                <div
                  role="status"
                  className="mt-5 rounded-xl p-5 bg-light-primary-container border border-royal-blue text-navy flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-whatsapp shrink-0" aria-hidden="true" />
                      <p className="font-bold text-[15px]">
                        धन्यवाद {savedBooking.name}! आपकी 3 दिन फ्री डेमो क्लास की बुकिंग दर्ज हो
                        गई है।
                      </p>
                    </div>
                    {savedBooking.referenceId && (
                      <span className="font-numeric font-bold text-xs text-royal-blue tabular-nums">
                        रेफ़रेंस: {savedBooking.referenceId}
                      </span>
                    )}
                  </div>

                  <div className="text-sm text-navy bg-white rounded-lg p-3 border border-light-outline-variant grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <span>
                      <strong>कोर्स:</strong> {savedBooking.course}
                    </span>
                    <span>
                      <strong>बैच:</strong> {savedBooking.batch}
                    </span>
                    <span>
                      <strong>मोबाइल:</strong>{' '}
                      <span className="font-numeric tabular-nums">{savedBooking.phone}</span>
                    </span>
                    <span>
                      <strong>गाँव:</strong> {savedBooking.village}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <a
                      href={buildWhatsAppUrl(formatWhatsAppBookingMessage(savedBooking))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-md bg-whatsapp text-white font-bold text-sm hover:opacity-95 transition-opacity"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>WhatsApp पर बुकिंग कन्फर्म करें</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyMessage}
                      className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-md bg-white border border-light-outline-variant text-navy font-bold text-sm hover:bg-ice-blue transition-colors"
                    >
                      <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{copied ? 'कॉपी हो गया' : 'मैसेज कॉपी करें'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant">
                <span>सभी लीड्स सुरक्षित सर्वर और Google Sheets में सिंक की जा सकती हैं।</span>
                <button
                  type="button"
                  onClick={() => {
                    setAdminInitialTab('sheets');
                    setAdminOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 font-bold text-royal-blue hover:underline"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Google Sheets लीड्स खोलें</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Local SEO Footer */}
      <footer className="bg-navy text-white pt-12 pb-24 md:pb-12 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-light-outline">
          <div>
            <h2 className="font-numeric font-bold text-[20px] leading-[28px] text-yellow">
              Digital Sarthi Academy
            </h2>
            <p className="text-[18px] leading-[26px] font-semibold text-white mt-1">
              आज सीखें, कल आगे बढ़ें!
            </p>
            <p className="text-[15px] leading-[24px] text-light-primary-container mt-3">
              पोटमदगा, दुलमी, रामगढ़ और आसपास के 10 किमी क्षेत्र के सभी गाँवों के छात्रों के लिए
              विश्वसनीय कंप्यूटर प्रशिक्षण केंद्र।
            </p>
          </div>

          <div>
            <h3 className="text-[18px] leading-[26px] font-semibold text-yellow mb-3">
              पता एवं संपर्क
            </h3>
            <p className="text-[15px] leading-[24px] text-white">
              पोटमदगा, पोस्ट ऑफिस के सामने, दुलमी, रामगढ़, झारखंड – 825101
            </p>
            <p className="text-[15px] leading-[24px] text-white mt-2">
              फ़ोन / WhatsApp:{' '}
              <a
                href={PHONE_TEL}
                className="font-numeric font-bold text-yellow hover:underline tabular-nums"
              >
                {PHONE_NUMBER}
              </a>
            </p>
          </div>

          <div>
            <h3 className="text-[18px] leading-[26px] font-semibold text-yellow mb-3">
              त्वरित लिंक
            </h3>
            <ul className="flex flex-col gap-2 text-[15px]">
              <li>
                <a href="#courses" className="hover:text-yellow transition-colors">
                  कोर्स एवं फीस
                </a>
              </li>
              <li>
                <a href="#combos" className="hover:text-yellow transition-colors">
                  कॉम्बो ऑफर्स
                </a>
              </li>
              <li>
                <a href="#timings" className="hover:text-yellow transition-colors">
                  बैच टाइमिंग
                </a>
              </li>
              <li>
                <a href="#csc-cyber" className="hover:text-yellow transition-colors">
                  CSC एवं साइबर कैफ़े
                </a>
              </li>
              <li>
                <a href="#booking" className="hover:text-yellow transition-colors">
                  फ्री डेमो बुक करें
                </a>
              </li>
              <li className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAdminInitialTab('bookings');
                    setAdminOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-yellow hover:underline font-semibold"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>स्टाफ एडमिन पोर्टल</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setAdminInitialTab('sheets');
                    setAdminOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-light-primary-container hover:text-yellow hover:underline font-semibold"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Google Sheets लीड्स एम्बेड</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 text-center text-xs text-light-primary-container">
          © 2026 Digital Sarthi Academy, Potamdaga, Dulmi, Ramgarh. सर्वाधिकार सुरक्षित।
        </div>
      </footer>

      {/* Sticky Mobile Conversion Bar (< 768px) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-light-outline-variant p-2 grid grid-cols-2 gap-2 shadow-lg">
        <a
          href={PHONE_TEL}
          className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md bg-navy text-white font-bold text-[15px] whitespace-nowrap"
        >
          <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>कॉल करें</span>
        </a>
        <a
          href={mobileWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md bg-whatsapp text-white font-bold text-[15px] whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>WhatsApp बुकिंग</span>
        </a>
      </div>

      <AdminPortalModal
        open={adminOpen}
        initialTab={adminInitialTab}
        onClose={() => setAdminOpen(false)}
      />
    </>
  );
}
