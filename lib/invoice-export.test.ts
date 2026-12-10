import { test } from "node:test";
import assert from "node:assert/strict";
import { exportFileName, invoicesCsv, type ExportRow } from "./invoice-export.ts";

const row = (over: Partial<ExportRow> = {}): ExportRow => ({
  number: "LF/INV/2026/1002",
  date: "2026-12-10",
  client: "Sikka Estate",
  service: "Website development",
  folder: "Sikka Estate",
  totalPaise: 150000,
  ...over,
});

test("the header names every column, in order", () => {
  const csv = invoicesCsv([]);
  assert.match(csv, /Invoice number,Date,Client,Service,Folder,Amount \(INR\)/);
});

test("amounts leave as rupee numbers a spreadsheet can add up", () => {
  const csv = invoicesCsv([row({ totalPaise: 1800000 })]);
  assert.match(csv, /LF\/INV\/2026\/1002,2026-12-10,Sikka Estate,Website development,Sikka Estate,18000\.00/);
});

test("half a rupee keeps both decimals", () => {
  const csv = invoicesCsv([row({ totalPaise: 112550 })]);
  assert.match(csv, /,1125\.50\r\n$/);
});

test("a comma or quote in a client name survives the round trip", () => {
  const csv = invoicesCsv([row({ client: 'Sharma, "Ravi" & Co' })]);
  assert.match(csv, /"Sharma, ""Ravi"" & Co"/);
});

test("a client name that looks like a formula is not executed by Excel", () => {
  const csv = invoicesCsv([row({ client: "=cmd|' /C calc'!A0" })]);
  assert.match(csv, /'=cmd\|' \/C calc'!A0/);
  assert.ok(!/(^|,)=cmd/.test(csv), "the cell must not start with =");
});

test("stray newlines and control bytes cannot break the row apart", () => {
  const csv = invoicesCsv([row({ client: "Line one\nLine two\u0000" })]);
  const lines = csv.split("\r\n");
  assert.equal(lines.length, 3, "header, one row, trailing blank");
  assert.match(lines[1], /Line one Line two/);
});

test("rows keep their order and each gets its own line", () => {
  const csv = invoicesCsv([row(), row({ number: "LF/INV/2026/1001" })]);
  const body = csv.replace("\uFEFF", "").trimEnd().split("\r\n");
  assert.equal(body.length, 3);
  assert.ok(body[1].startsWith("LF/INV/2026/1002"));
  assert.ok(body[2].startsWith("LF/INV/2026/1001"));
});

test("the file name is safe on disk and says which folder it is", () => {
  assert.equal(exportFileName(null, "2026-12-10"), "lawfic-invoices-2026-12-10.csv");
  assert.equal(exportFileName("MV Homes", "2026-12-10"), "lawfic-invoices-mv-homes-2026-12-10.csv");
  assert.equal(exportFileName('  Sikka / Estate!! ', "2026-12-10"), "lawfic-invoices-sikka-estate-2026-12-10.csv");
});
