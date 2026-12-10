"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { InvoiceLineKind } from "@/lib/invoices";

/**
 * Back-office invoice actions.
 *
 * Same contract as app/admin/actions.ts: every one of these is a thin
 * wrapper over a security-definer function that re-checks `is_staff()` in
 * the database. The check here is a courtesy; the check that matters is
 * the one in the function.
 *
 * Amounts arrive from the form in whole rupees and are converted to paise
 * here. The database never sees a float.
 */

async function client() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user ? supabase : null;
}

type RpcError = { code?: string; message: string };

function rpcError(error: RpcError, fallback: string): string {
  if (error.code === "42501") return "You are not staff.";
  if (error.code === "22023") return error.message;
  if (error.code === "P0002") return "That record could not be found.";
  if (error.code === "23505") return "That is already in use.";
  console.error("[admin/invoices]", error);
  return fallback;
}

const clean = (v: FormDataEntryValue | null): string | null => {
  const t = String(v ?? "").trim();
  return t === "" ? null : t;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Customer fields, as they arrive from either customer form. */
function parseCustomer(formData: FormData) {
  const fullName = clean(formData.get("fullName"));
  const phone = clean(formData.get("phone"));
  const email = clean(formData.get("email"));
  const address = clean(formData.get("address"));
  const gstin = clean(formData.get("gstin"))?.toUpperCase() ?? null;

  if (!fullName || fullName.length < 2) return { error: "Enter the customer's full name." };
  if (phone && phone.replace(/\D/g, "").length < 6) {
    return { error: "That phone number does not look right." };
  }
  if (email && !EMAIL_RE.test(email)) return { error: "That email does not look right." };
  if (gstin && gstin.length !== 15) return { error: "A GSTIN is 15 characters." };

  return { data: { fullName, phone, email, address, gstin } };
}

const LineInput = z.object({
  kind: z.enum(["government", "professional", "other"]),
  description: z.string().trim().min(1).max(200),
  amountRupees: z.coerce.number().int().min(0).max(10000000),
});

/** Lines arrive as one hidden JSON field; the editor keeps it in sync. */
function parseLines(formData: FormData) {
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("linesJson") ?? "[]"));
  } catch {
    return { error: "The bill lines could not be read. Try again." };
  }

  const parsed = z.array(LineInput).min(1).max(50).safeParse(raw);
  if (!parsed.success) return { error: "Check the bill lines and try again." };

  const lines = parsed.data.map((l) => ({
    kind: l.kind as InvoiceLineKind,
    description: l.description,
    amount_paise: l.amountRupees * 100,
  }));

  if (lines.reduce((sum, l) => sum + l.amount_paise, 0) <= 0) {
    return { error: "A bill has to come to more than zero." };
  }

  return { data: lines };
}

/**
 * GST rate, as staff type it ("18" means 18%). Blank means no GST is
 * charged on this invoice. No rate is ever defaulted: LAWFIC has not
 * confirmed one.
 */
function parseGstBps(formData: FormData): { bps: number | null } | { error: string } {
  const raw = String(formData.get("gstPercent") ?? "").trim();
  if (raw === "") return { bps: null };
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > 100) {
    return { error: "GST must be between 0 and 100 percent." };
  }
  return { bps: Math.round(n * 100) };
}

function parseDueDate(formData: FormData): { date: string | null } | { error: string } {
  const raw = String(formData.get("dueDate") ?? "").trim();
  if (raw === "") return { date: null };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return { error: "The due date does not look right." };
  return { date: raw };
}

export async function createCustomer(formData: FormData) {
  const supabase = await client();
  if (!supabase) return { error: "Not signed in." };

  const parsed = parseCustomer(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { data, error } = await supabase.rpc("create_customer", {
    p_full_name: parsed.data.fullName,
    p_phone: parsed.data.phone,
    p_email: parsed.data.email,
    p_address: parsed.data.address,
    p_gstin: parsed.data.gstin,
    p_user_id: null,
  });

  if (error) return { error: rpcError(error, "Could not save that customer.") };

  revalidatePath("/admin/invoices/customers");
  return { ok: true, id: (data as { id: string }).id };
}

export async function updateCustomer(formData: FormData) {
  const supabase = await client();
  if (!supabase) return { error: "Not signed in." };

  const customerId = String(formData.get("customerId") ?? "");
  const parsed = parseCustomer(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { error } = await supabase.rpc("update_customer", {
    p_customer_id: customerId,
    p_full_name: parsed.data.fullName,
    p_phone: parsed.data.phone,
    p_email: parsed.data.email,
    p_address: parsed.data.address,
    p_gstin: parsed.data.gstin,
    p_user_id: null,
  });

  if (error) return { error: rpcError(error, "Could not save that customer.") };

  revalidatePath("/admin/invoices/customers");
  revalidatePath(`/admin/invoices/customers/${customerId}`);
  return { ok: true, id: customerId };
}

export async function createInvoice(formData: FormData) {
  const supabase = await client();
  if (!supabase) return { error: "Not signed in." };

  // Which customer: an existing one, or one created inline on this form.
  let customerId = String(formData.get("customerId") ?? "");
  if (customerId === "new") {
    const parsed = parseCustomer(formData);
    if ("error" in parsed) return { error: parsed.error };
    const { data, error } = await supabase.rpc("create_customer", {
      p_full_name: parsed.data.fullName,
      p_phone: parsed.data.phone,
      p_email: parsed.data.email,
      p_address: parsed.data.address,
      p_gstin: parsed.data.gstin,
      p_user_id: null,
    });
    if (error) return { error: rpcError(error, "Could not save that customer.") };
    customerId = (data as { id: string }).id;
    // If the invoice below fails, the customer stays saved — that is fine,
    // they are a real contact either way. Staff can bill them next.
  }
  if (!customerId) return { error: "Pick a customer for this bill." };

  const lines = parseLines(formData);
  if ("error" in lines) return { error: lines.error };

  const gst = parseGstBps(formData);
  if ("error" in gst) return { error: gst.error };

  const due = parseDueDate(formData);
  if ("error" in due) return { error: due.error };

  const orderId = clean(formData.get("orderId"));

  const { data, error } = await supabase.rpc("create_invoice", {
    p_customer_id: customerId,
    p_order_id: orderId,
    p_lines: lines.data,
    p_gst_rate_bps: gst.bps,
    p_notes: clean(formData.get("notes")),
    p_due_date: due.date,
  });

  if (error) return { error: rpcError(error, "Could not save that bill.") };

  const id = (data as { id: string }).id;
  revalidatePath("/admin/invoices");
  revalidatePath(`/admin/invoices/customers/${customerId}`);
  return { ok: true, id };
}

export async function updateInvoice(formData: FormData) {
  const supabase = await client();
  if (!supabase) return { error: "Not signed in." };

  const invoiceId = String(formData.get("invoiceId") ?? "");

  const lines = parseLines(formData);
  if ("error" in lines) return { error: lines.error };

  const gst = parseGstBps(formData);
  if ("error" in gst) return { error: gst.error };

  const due = parseDueDate(formData);
  if ("error" in due) return { error: due.error };

  const billingName = clean(formData.get("billingName"));
  if (!billingName) return { error: "The billed-to name cannot be blank." };

  const { error } = await supabase.rpc("update_invoice", {
    p_invoice_id: invoiceId,
    p_lines: lines.data,
    p_gst_rate_bps: gst.bps,
    p_notes: clean(formData.get("notes")),
    p_due_date: due.date,
    p_billing_name: billingName,
    p_billing_phone: clean(formData.get("billingPhone")),
    p_billing_email: clean(formData.get("billingEmail")),
    p_billing_address: clean(formData.get("billingAddress")),
    p_billing_gstin: clean(formData.get("billingGstin"))?.toUpperCase() ?? null,
  });

  if (error) return { error: rpcError(error, "Could not save those changes.") };

  revalidatePath("/admin/invoices");
  revalidatePath(`/admin/invoices/${invoiceId}`);
  return { ok: true };
}

export async function issueInvoice(formData: FormData) {
  const supabase = await client();
  if (!supabase) return { error: "Not signed in." };

  const invoiceId = String(formData.get("invoiceId") ?? "");

  const { error } = await supabase.rpc("issue_invoice", { p_invoice_id: invoiceId });

  if (error) return { error: rpcError(error, "Could not issue that bill.") };

  revalidatePath("/admin/invoices");
  revalidatePath(`/admin/invoices/${invoiceId}`);
  return { ok: true };
}

export async function recordInvoicePaid(formData: FormData) {
  const supabase = await client();
  if (!supabase) return { error: "Not signed in." };

  const invoiceId = String(formData.get("invoiceId") ?? "");

  const { error } = await supabase.rpc("record_invoice_paid", {
    p_invoice_id: invoiceId,
    p_payment_reference: clean(formData.get("paymentReference")),
  });

  if (error) return { error: rpcError(error, "Could not mark that bill paid.") };

  revalidatePath("/admin/invoices");
  revalidatePath(`/admin/invoices/${invoiceId}`);
  return { ok: true };
}

export async function voidInvoice(formData: FormData) {
  const supabase = await client();
  if (!supabase) return { error: "Not signed in." };

  const invoiceId = String(formData.get("invoiceId") ?? "");
  const reason = clean(formData.get("reason"));
  if (!reason) return { error: "Give a reason the customer can read." };

  const { error } = await supabase.rpc("void_invoice", {
    p_invoice_id: invoiceId,
    p_reason: reason,
  });

  if (error) return { error: rpcError(error, "Could not void that bill.") };

  revalidatePath("/admin/invoices");
  revalidatePath(`/admin/invoices/${invoiceId}`);
  return { ok: true };
}
