/**
 * Exporting the invoice list as a CSV — the file "Export CSV" hands over on
 * /admin/invoices. Spreadsheet-bound, so the rules here are about Excel and
 * Google Sheets reading the file honestly, not about aesthetics.
 *
 * MONEY IS PAISE INSIDE, RUPEES AT THE EDGES — the amount column is written
 * as a plain rupee number (18000.00) so a spreadsheet adds it up as a number
 * rather than treating it as text.
 */

export type ExportRow = {
  number: string;
  /** YYYY-MM-DD, as stored. */
  date: string;
  client: string;
  service: string;
  folder: string;
  totalPaise: number;
};

const HEADERS = ["Invoice number", "Date", "Client", "Service", "Folder", "Amount (INR)"];

/**
 * A cell that would make a spreadsheet execute it instead of show it.
 * =cmd|' /C calc'!A0 and its friends start with one of these characters.
 */
const FORMULA_START = /^[=+\-@\t\r]/;

/** A value as it goes into the file: quoted when it needs to be, neutralised when it would run. */
function cell(value: string): string {
  let v = value ?? "";
  /* Strip the control characters spreadsheets treat as structure but nobody
     types: a newline inside a cell is legal (and quoted below), a lone \r or
     NUL is just noise. */
  v = v.replace(/[\r\n]+/g, " ").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "").trim();
  if (FORMULA_START.test(v)) v = `'${v}`;
  if (/[",;]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

/** The whole file: a header line, then one line per invoice. */
export function invoicesCsv(rows: ExportRow[]): string {
  const lines = [HEADERS.map(cell).join(",")];
  for (const r of rows) {
    const rupees = (Number(r.totalPaise) / 100).toFixed(2);
    lines.push([r.number, r.date, r.client, r.service, r.folder, rupees].map(cell).join(","));
  }
  /* BOM: without it Excel reads the file as the system codepage and the ₹
     (and any client name outside ASCII) turns into mojibake. */
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

/** lawfic-invoices-2026-12-10.csv, or lawfic-invoices-sikka-estate-….csv for one folder. */
export function exportFileName(folderName: string | null, todayISO: string): string {
  const base = folderName
    ? `lawfic-invoices-${folderName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}`
    : "lawfic-invoices";
  return `${base}-${todayISO}.csv`;
}
