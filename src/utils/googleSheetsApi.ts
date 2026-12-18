import {
  LEAD_SHEET_HEADERS,
  bookingToSheetRow,
  formatA1SheetRange,
  rowsNeedHeaderRow,
  type SheetLeadInput,
} from './sheetsHelpers';

export interface SheetTabMeta {
  sheetId: number;
  title: string;
}

export interface SpreadsheetMeta {
  spreadsheetId: string;
  title: string;
  sheets: SheetTabMeta[];
}

export class SheetsApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

async function parseGoogleError(res: Response, fallback: string): Promise<never> {
  let detail = fallback;
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    if (body?.error?.message) {
      detail = body.error.message;
    }
  } catch {
    // ignore json parse failure
  }
  throw new SheetsApiError(detail, res.status);
}

export async function fetchSpreadsheetMeta(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMeta> {
  const url = `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,properties.title,sheets.properties(sheetId,title)`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    await parseGoogleError(res, 'Google Sheet मेटाडेटा लोड नहीं हो सका।');
  }
  const data = (await res.json()) as {
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  };
  const sheets: SheetTabMeta[] = (data.sheets ?? [])
    .map((s) => ({
      sheetId: s.properties?.sheetId ?? 0,
      title: s.properties?.title ?? '',
    }))
    .filter((s) => s.title.length > 0);

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Untitled Spreadsheet',
    sheets,
  };
}

export async function fetchSheetValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  cellRange = 'A1:H200'
): Promise<string[][]> {
  const range = formatA1SheetRange(sheetTitle, cellRange);
  const url = `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    await parseGoogleError(res, 'शीट डेटा लोड नहीं हो सका।');
  }
  const data = (await res.json()) as { values?: string[][] };
  return Array.isArray(data.values) ? data.values : [];
}

export async function createLeadsSpreadsheet(
  accessToken: string,
  spreadsheetTitle = 'Digital Sarthi Academy — Student Leads'
): Promise<{ spreadsheetId: string; title: string; sheetName: string }> {
  const defaultSheetTitle = 'Student Leads';
  const createRes = await fetch(SHEETS_BASE, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title: spreadsheetTitle },
      sheets: [{ properties: { title: defaultSheetTitle } }],
    }),
  });
  if (!createRes.ok) {
    await parseGoogleError(createRes, 'नई Google Sheet नहीं बनाई जा सकी।');
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    properties?: { title?: string };
  };
  const spreadsheetId = created.spreadsheetId;

  const headerRange = formatA1SheetRange(defaultSheetTitle, 'A1:H1');
  const headerRes = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(headerRange)}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [[...LEAD_SHEET_HEADERS]],
      }),
    }
  );
  if (!headerRes.ok) {
    await parseGoogleError(headerRes, 'शीट हेडर लिखने में त्रुटि आई।');
  }

  return {
    spreadsheetId,
    title: created.properties?.title || spreadsheetTitle,
    sheetName: defaultSheetTitle,
  };
}

export async function appendLeadsToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  leads: SheetLeadInput[]
): Promise<number> {
  if (leads.length === 0) return 0;

  const existing = await fetchSheetValues(accessToken, spreadsheetId, sheetTitle, 'A1:H2');
  const rowsToAppend: string[][] = [];
  if (rowsNeedHeaderRow(existing)) {
    rowsToAppend.push([...LEAD_SHEET_HEADERS]);
  }
  for (const lead of leads) {
    rowsToAppend.push(bookingToSheetRow(lead));
  }

  const appendRange = formatA1SheetRange(sheetTitle, 'A:H');
  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(appendRange)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: rowsToAppend }),
    }
  );
  if (!res.ok) {
    await parseGoogleError(res, 'Google Sheet में लीड्स अपडेट नहीं हो सकीं।');
  }

  return leads.length;
}
