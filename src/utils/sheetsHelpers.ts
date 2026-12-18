import type { BookingStatus } from './bookingValidation.ts';

export const LEAD_SHEET_HEADERS = [
  'रेफ़रेंस ID',
  'छात्र का नाम',
  'मोबाइल नंबर',
  'गाँव / क्षेत्र',
  'कोर्स / कॉम्बो',
  'बैच टाइमिंग',
  'स्टेटस',
  'बुकिंग समय',
] as const;

const STATUS_HINDI_LABELS: Record<BookingStatus, string> = {
  new: 'नया',
  contacted: 'संपर्क किया गया',
  enrolled: 'एडमिशन कन्फर्म',
};

const SPREADSHEET_ID_PATTERN = /^[a-zA-Z0-9_-]{15,120}$/;

export function parseSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (SPREADSHEET_ID_PATTERN.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'docs.google.com') {
      return null;
    }
    const match = /^\/spreadsheets\/d\/([a-zA-Z0-9_-]{15,120})(?:\/|$)/.exec(parsed.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function buildGoogleSheetEmbedUrl(spreadsheetId: string): string {
  const cleanId = parseSpreadsheetId(spreadsheetId);
  if (!cleanId) {
    throw new Error('Invalid spreadsheet ID');
  }
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cleanId)}/edit?usp=sharing&rm=minimal&widget=true&headers=false`;
}

export function buildGoogleSheetExternalUrl(spreadsheetId: string): string {
  const cleanId = parseSpreadsheetId(spreadsheetId);
  if (!cleanId) {
    throw new Error('Invalid spreadsheet ID');
  }
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cleanId)}/edit`;
}

export function formatA1SheetRange(sheetTitle: string, cellRange = 'A1:H200'): string {
  const cleanTitle = sheetTitle.trim();
  if (!cleanTitle) {
    throw new Error('Sheet title is required');
  }
  const escapedTitle = cleanTitle.replace(/'/g, "''");
  return `'${escapedTitle}'!${cellRange}`;
}

export function sanitizeSpreadsheetCell(value: string): string {
  const clean = value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  if (!clean) return '';
  if (/^[=+\-@]/.test(clean)) {
    return `'${clean}`;
  }
  return clean;
}

export interface SheetLeadInput {
  referenceId: string;
  name: string;
  phone: string;
  village: string;
  course: string;
  batch: string;
  status: BookingStatus;
  createdAt: string;
}

export function bookingToSheetRow(booking: SheetLeadInput): string[] {
  const formattedDate = booking.createdAt.replace('T', ' ').slice(0, 19);
  return [
    sanitizeSpreadsheetCell(booking.referenceId),
    sanitizeSpreadsheetCell(booking.name),
    sanitizeSpreadsheetCell(booking.phone),
    sanitizeSpreadsheetCell(booking.village),
    sanitizeSpreadsheetCell(booking.course),
    sanitizeSpreadsheetCell(booking.batch),
    sanitizeSpreadsheetCell(STATUS_HINDI_LABELS[booking.status] ?? booking.status),
    sanitizeSpreadsheetCell(formattedDate),
  ];
}

export function rowsNeedHeaderRow(existingRows: string[][] | undefined): boolean {
  if (!existingRows || existingRows.length === 0) {
    return true;
  }
  const firstRow = existingRows[0] ?? [];
  return firstRow.every((cell) => String(cell ?? '').trim() === '');
}
