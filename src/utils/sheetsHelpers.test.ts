import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEAD_SHEET_HEADERS,
  bookingToSheetRow,
  buildGoogleSheetEmbedUrl,
  formatA1SheetRange,
  parseSpreadsheetId,
  rowsNeedHeaderRow,
  sanitizeSpreadsheetCell,
} from './sheetsHelpers.ts';

test('parseSpreadsheetId extracts ID from valid Google Sheets URLs and raw IDs', () => {
  const id = '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms';
  assert.equal(
    parseSpreadsheetId(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=0`),
    id
  );
  assert.equal(parseSpreadsheetId(id), id);
  assert.equal(parseSpreadsheetId('https://evil.example.com/spreadsheets/d/12345678901234567'), null);
  assert.equal(parseSpreadsheetId('javascript:alert(1)'), null);
  assert.equal(parseSpreadsheetId('short'), null);
});

test('formatA1SheetRange escapes single quotes and preserves spaces', () => {
  assert.equal(formatA1SheetRange('Student Leads', 'A1:H200'), "'Student Leads'!A1:H200");
  assert.equal(formatA1SheetRange("Sarthi's Leads", 'A:H'), "'Sarthi''s Leads'!A:H");
});

test('sanitizeSpreadsheetCell blocks formula injection prefixes and control chars', () => {
  assert.equal(sanitizeSpreadsheetCell('=CMD("calc")'), "'=CMD(\"calc\")");
  assert.equal(sanitizeSpreadsheetCell('+919334458175'), "'+919334458175");
  assert.equal(sanitizeSpreadsheetCell('@SUM(A1:A2)'), "'@SUM(A1:A2)");
  assert.equal(sanitizeSpreadsheetCell('राहुल\nकुमार'), 'राहुल कुमार');
});

test('bookingToSheetRow outputs 8 columns aligned with LEAD_SHEET_HEADERS', () => {
  const row = bookingToSheetRow({
    referenceId: 'DSA-2026-AB12CD',
    name: 'राहुल कुमार',
    phone: '9876543210',
    village: 'पोटमदगा',
    course: 'DCA (₹3,500)',
    batch: 'सुबह: 10:00 AM – 11:30 AM',
    status: 'new',
    createdAt: '2026-12-18T10:00:00.000Z',
  });
  assert.equal(row.length, LEAD_SHEET_HEADERS.length);
  assert.equal(row[0], 'DSA-2026-AB12CD');
  assert.equal(row[6], 'नया');
  assert.equal(row[7], '2026-12-18 10:00:00');
});

test('buildGoogleSheetEmbedUrl constructs validated docs.google.com edit URL', () => {
  const url = buildGoogleSheetEmbedUrl('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms');
  assert.ok(url.startsWith('https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit'));
});

test('rowsNeedHeaderRow detects empty vs populated sheets', () => {
  assert.equal(rowsNeedHeaderRow(undefined), true);
  assert.equal(rowsNeedHeaderRow([]), true);
  assert.equal(rowsNeedHeaderRow([['', '']]), true);
  assert.equal(rowsNeedHeaderRow([['रेफ़रेंस ID', 'छात्र का नाम']]), false);
});
