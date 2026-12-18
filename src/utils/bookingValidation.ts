export const ALLOWED_COURSES = [
  'Basic Computer (₹1,500)',
  'Internet & Digital Skills (₹1,000)',
  'MS Office Professional (₹2,000)',
  'DCA (₹3,500)',
  'ADCA (₹7,500)',
  'DTP (₹2,500)',
  'Typing - Hindi & English (₹1,500)',
  'Spoken English (₹1,500)',
  'AI Skills (₹2,000)',
  'Smart Student Pack (₹4,000)',
  'Job Ready Pack (₹6,000)',
  'Professional Career Pack (₹10,000)',
] as const;

export const ALLOWED_BATCHES = [
  'सुबह: 10:00 AM – 11:30 AM',
  'दोपहर: 11:30 AM – 1:00 PM',
  'दोपहर: 2:00 PM – 3:30 PM',
  'शाम: 3:30 PM – 5:00 PM',
  'रात: 5:30 PM – 7:00 PM',
] as const;

export type BookingStatus = 'new' | 'contacted' | 'enrolled';

export interface BookingInput {
  name: string;
  phone: string;
  village: string;
  course: string;
  batch: string;
}

export interface ValidatedBooking {
  name: string;
  phone: string;
  village: string;
  course: string;
  batch: string;
}

export type ValidationResult =
  | { ok: true; data: ValidatedBooking }
  | { ok: false; error: string };

export function sanitizeText(value: unknown, maxLength = 80): string {
  if (typeof value !== 'string') return '';
  // Strip control characters and collapse excessive whitespace
  return value
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function normalizeIndianPhone(value: unknown): string {
  if (typeof value !== 'string') return '';
  const digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianPhone(digits: string): boolean {
  return /^[6-9]\d{9}$/.test(digits);
}

export function validateBookingInput(raw: Partial<Record<keyof BookingInput, unknown>>): ValidationResult {
  const name = sanitizeText(raw.name, 80);
  const phone = normalizeIndianPhone(raw.phone);
  const village = sanitizeText(raw.village, 80);
  const course = sanitizeText(raw.course, 80);
  const batch = sanitizeText(raw.batch, 80);

  if (name.length < 2) {
    return {
      ok: false,
      error: 'कृपया छात्र का पूरा नाम (कम से कम 2 अक्षर) लिखें।',
    };
  }

  if (!isValidIndianPhone(phone)) {
    return {
      ok: false,
      error: 'कृपया सही 10 अंकों का भारतीय मोबाइल / WhatsApp नंबर दर्ज करें।',
    };
  }

  if (village.length < 2) {
    return {
      ok: false,
      error: 'कृपया अपने गाँव या क्षेत्र का सही नाम लिखें।',
    };
  }

  if (!(ALLOWED_COURSES as readonly string[]).includes(course)) {
    return {
      ok: false,
      error: 'कृपया सूची में से एक मान्य कोर्स या कॉम्बो चुनें।',
    };
  }

  if (!(ALLOWED_BATCHES as readonly string[]).includes(batch)) {
    return {
      ok: false,
      error: 'कृपया उपलब्ध बैच टाइमिंग में से एक समय चुनें।',
    };
  }

  return {
    ok: true,
    data: { name, phone, village, course, batch },
  };
}

export function formatWhatsAppBookingMessage(booking: ValidatedBooking & { referenceId?: string }): string {
  const refLine = booking.referenceId ? `• बुकिंग रेफ़रेंस: ${booking.referenceId}\n` : '';
  return (
    `नमस्ते Digital Sarthi Academy! मुझे 3 दिन की फ्री डेमो क्लास / एडमिशन बुक करना है:\n\n` +
    refLine +
    `• छात्र का नाम: ${booking.name}\n` +
    `• मोबाइल नंबर: ${booking.phone}\n` +
    `• गाँव / क्षेत्र: ${booking.village}\n` +
    `• पसंदीदा कोर्स / कॉम्बो: ${booking.course}\n` +
    `• बैच टाइमिंग: ${booking.batch}`
  );
}
