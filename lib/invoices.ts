/**
 * Invoices — the bill record.
 *
 * A bill is a document, not a price on an order. It has a number, a
 * customer, line items, a status, and totals that the database computes
 * from the lines — a caller cannot store a total that does not reconcile.
 *
 * Money is paise everywhere, and an integer everywhere, exactly like
 * lib/money.ts. Rupees exist only at the moment something is displayed or
 * a user types an amount.
 */

export const INVOICE_STATUSES = ["draft", "issued", "paid", "void"] as const;

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export type InvoiceLineKind = "government" | "professional" | "other";

export type InvoiceLine = {
  id: string;
  invoice_id: string;
  kind: InvoiceLineKind;
  description: string;
  amount_paise: number;
  sort_order: number;
};

export type Invoice = {
  id: string;
  number: string;
  customer_id: string;
  order_id: string | null;
  status: InvoiceStatus;
  /** GST rate in basis points (1800 = 18%). Null means no GST is charged. */
  gst_rate_bps: number | null;
  subtotal_paise: number;
  gst_paise: number;
  total_paise: number;
  billing_name: string;
  billing_phone: string | null;
  billing_email: string | null;
  billing_address: string | null;
  billing_gstin: string | null;
  notes: string | null;
  due_date: string | null;
  issued_at: string | null;
  paid_at: string | null;
  payment_reference: string | null;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type Customer = {
  id: string;
  user_id: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  gstin: string | null;
  created_at: string;
  updated_at: string;
};

type Meta = {
  label: string;
  /** What staff should understand is happening. */
  blurb: string;
  tone: "neutral" | "action" | "good" | "bad";
};

export const INVOICE_STATUS_META: Record<InvoiceStatus, Meta> = {
  draft: {
    label: "Draft",
    blurb: "Being prepared. Not sent yet — still editable.",
    tone: "neutral",
  },
  issued: {
    label: "Issued",
    blurb: "Sent to the customer. Locked — correct it by void and reissue.",
    tone: "action",
  },
  paid: {
    label: "Paid",
    blurb: "Money received.",
    tone: "good",
  },
  void: {
    label: "Void",
    blurb: "Cancelled. Kept for the record, never deleted.",
    tone: "bad",
  },
};

export const INVOICE_LINE_KINDS: { value: InvoiceLineKind; label: string }[] = [
  { value: "government", label: "Government fee" },
  { value: "professional", label: "Professional fee" },
  { value: "other", label: "Other" },
];

/**
 * Client-side totals preview. Mirrors the database exactly: GST is charged
 * on professional-kind lines only, rounded to the nearest paise. The
 * database is authoritative — this is only so the form can show the number
 * before saving.
 */
export function invoiceTotals(
  lines: { kind: InvoiceLineKind; amount_paise: number }[],
  gstRateBps: number | null
): { subtotalPaise: number; gstPaise: number; totalPaise: number } {
  const subtotalPaise = lines.reduce((sum, l) => sum + l.amount_paise, 0);
  const professionalPaise = lines
    .filter((l) => l.kind === "professional")
    .reduce((sum, l) => sum + l.amount_paise, 0);
  const gstPaise =
    gstRateBps === null ? 0 : Math.round((professionalPaise * gstRateBps) / 10000);
  return { subtotalPaise, gstPaise, totalPaise: subtotalPaise + gstPaise };
}
