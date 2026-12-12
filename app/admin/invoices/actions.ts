"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { describeWriteError, staffClient } from "@/lib/admin-gate";
import { servicePreset, totals, type InvoiceData } from "@/lib/studio-invoice";

/**
 * Saving and deleting studio invoices.
 *
 * The whole bill is stored as JSON so it can be redrawn exactly; the few
 * columns beside it (number, date, client, service, total) are what the list
 * page sorts and searches by. The total is worked out here again rather than
 * trusted from the browser.
 */

const text = (max: number) => z.string().max(max).default("");

const Schema = z.object({
  heading: text(60),
  number: z.string().trim().min(1, "Give the invoice a number.").max(40),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the invoice date."),
  quoteRef: text(60),
  service: z.enum([
    "website",
    "ecommerce",
    "app",
    "marketing",
    "seo",
    "social",
    "photoshoot",
    "leads",
    "saas",
    "branding",
    "renewal",
    "other",
  ]),
  client: z.object({
    business: text(120),
    person: text(120),
    phone: text(60),
    email: text(160),
    address: text(400),
    gstin: text(20),
  }),
  items: z
    .array(
      z.object({
        id: z.string().max(40),
        title: text(200),
        qty: z.number().min(0).max(100000),
        rate: z.number().min(0).max(1_00_00_00_000),
      }),
    )
    .max(12),
  inclusions: z.array(z.string().max(80)).max(16),
  discount: z.number().min(0).max(1_00_00_00_000),
  tax: z.enum(["excluding", "not-applicable", "including", "add18"]),
  showTerms: z.boolean(),
  milestones: z
    .array(z.object({ id: z.string().max(40), percent: z.number().min(0).max(100), label: text(40), note: text(80) }))
    .max(4),
  showRenewal: z.boolean(),
  renewalText: text(400),
  note: text(400),
  issuer: z.object({
    phone: text(60),
    specialEmail: text(120),
    supportEmail: text(120),
    websites: text(120),
    address: text(400),
  }),
});

export type SaveResult = { ok: true; id: string } | { ok: false; error: string };

async function operator() {
  const gate = await staffClient();
  if ("error" in gate) return gate;
  const { data: can } = await gate.supabase.rpc("staff_can", { capability: "operate" });
  if (can === false) return { error: "Your role can view the back office but not make invoices." };
  return gate;
}

/**
 * Changing or removing what already exists — an issued bill, a folder, an
 * entry in the services list. Creating a brand-new bill only needs
 * `operator()`: staff generate invoices all day, but a bill that exists is
 * admin's call to alter or delete, and the database enforces the same line
 * through the `invoices` capability in the RLS policies.
 */
async function editor() {
  const gate = await operator();
  if ("error" in gate) return gate;
  const { data: can } = await gate.supabase.rpc("staff_can", { capability: "invoices" });
  if (can === false)
    return { error: "Staff accounts can create invoices, but not change or delete one that already exists. Ask an admin or owner." };
  return gate;
}

/**
 * Saving an invoice keeps its folder beside it. The folder is a column and
 * not part of the bill's JSON: moving every bill in a folder is then one
 * rename, not a rewrite of every row.
 */
export async function saveInvoice(id: string | null, input: InvoiceData, folderId: string | null = null): Promise<SaveResult> {
  const parsed = Schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Some details are not valid." };
  const data = parsed.data as InvoiceData;

  /* A new bill is a create; a bill with an id already exists, and changing
     it is the editor's gate rather than the operator's. */
  const gate = id ? await editor() : await operator();
  if ("error" in gate) return { ok: false, error: gate.error };

  const row = {
    number: data.number.trim(),
    issue_date: data.date,
    client_name: (data.client.business || data.client.person).trim(),
    service: servicePreset(data.service).label,
    total_paise: totals(data).total,
    folder_id: folderId || null,
    data,
  };

  const q = id
    ? gate.supabase.from("studio_invoices").update(row).eq("id", id).select("id").single()
    : gate.supabase.from("studio_invoices").insert(row).select("id").single();
  const { data: saved, error } = await q;

  if (error) {
    if (error.message.includes("duplicate key")) return { ok: false, error: `Invoice number ${row.number} is already used. Change the number and save again.` };
    if (error.message.includes("studio_invoices") && error.message.includes("does not exist"))
      return { ok: false, error: "The invoices table is not set up yet — run the studio_invoices migration in Supabase." };
    return { ok: false, error: describeWriteError(error.message) };
  }

  revalidatePath("/admin/invoices");
  return { ok: true, id: saved.id as string };
}

export async function deleteInvoice(id: string): Promise<{ ok: boolean; error?: string }> {
  const gate = await editor();
  if ("error" in gate) return { ok: false, error: gate.error };
  const { error } = await gate.supabase.from("studio_invoices").delete().eq("id", id);
  if (error) return { ok: false, error: describeWriteError(error.message) };
  revalidatePath("/admin/invoices");
  return { ok: true };
}

/* ── folders ────────────────────────────────────────────────────────────── */

export type FolderResult = { ok: true; id: string; name: string; kind: FolderKind } | { ok: false; error: string };

export type FolderKind = "customer" | "brand";

const folderName = z.string().trim().min(1, "Give the folder a name.").max(60);
const folderKind = z.enum(["customer", "brand"]);

/**
 * Create or rename a folder. The unique index on (kind, lower(name)) is what
 * actually stops duplicates — the message here just says it in words.
 */
export async function saveFolder(id: string | null, name: string, kind: FolderKind): Promise<FolderResult> {
  const n = folderName.safeParse(name);
  if (!n.success) return { ok: false, error: n.error.issues[0]?.message ?? "Give the folder a name." };
  const k = folderKind.safeParse(kind);
  if (!k.success) return { ok: false, error: "A folder is either for a customer or for a brand." };

  const gate = await editor();
  if ("error" in gate) return { ok: false, error: gate.error };

  const row = { name: n.data, kind: k.data };
  const q = id
    ? gate.supabase.from("studio_invoice_folders").update(row).eq("id", id).select("id, name, kind").single()
    : gate.supabase.from("studio_invoice_folders").insert(row).select("id, name, kind").single();
  const { data, error } = await q;

  if (error) {
    if (error.message.includes("duplicate key"))
      return { ok: false, error: `A ${k.data} folder called “${n.data}” already exists.` };
    if (error.message.includes("studio_invoice_folders") && error.message.includes("does not exist"))
      return { ok: false, error: "Folders are not set up yet — run supabase/migrations/20261210090000_invoice_folders_services.sql in Supabase." };
    return { ok: false, error: describeWriteError(error.message) };
  }

  revalidatePath("/admin/invoices");
  return { ok: true, id: data.id as string, name: data.name as string, kind: data.kind as FolderKind };
}

/** Folders never take their bills with them: the foreign key sets those loose. */
export async function deleteFolder(id: string): Promise<{ ok: boolean; error?: string }> {
  const gate = await editor();
  if ("error" in gate) return { ok: false, error: gate.error };
  const { error } = await gate.supabase.from("studio_invoice_folders").delete().eq("id", id);
  if (error) return { ok: false, error: describeWriteError(error.message) };
  revalidatePath("/admin/invoices");
  return { ok: true };
}

/** Move one bill into a folder, or out of one (null). */
export async function setInvoiceFolder(invoiceId: string, folderId: string | null): Promise<{ ok: boolean; error?: string }> {
  const gate = await editor();
  if ("error" in gate) return { ok: false, error: gate.error };
  const { error } = await gate.supabase.from("studio_invoices").update({ folder_id: folderId || null }).eq("id", invoiceId);
  if (error) return { ok: false, error: describeWriteError(error.message) };
  revalidatePath("/admin/invoices");
  return { ok: true };
}

/* ── the services catalogue ─────────────────────────────────────────────── */

export type ServiceResult = { ok: true; id: string; name: string; ratePaise: number } | { ok: false; error: string };

/** A service offered: its name and what it normally costs, in rupees as typed. */
export async function saveService(id: string | null, name: string, rateRupees: number): Promise<ServiceResult> {
  const n = z.string().trim().min(1, "Give the service a name.").max(120).safeParse(name);
  if (!n.success) return { ok: false, error: n.error.issues[0]?.message ?? "Give the service a name." };
  const rate = Number(rateRupees);
  if (!Number.isFinite(rate) || rate < 0 || rate > 1_00_00_000)
    return { ok: false, error: "That price is not a number this bill can carry." };
  const ratePaise = Math.round(rate * 100);

  const gate = await editor();
  if ("error" in gate) return { ok: false, error: gate.error };

  const row = { name: n.data, rate_paise: ratePaise };
  const q = id
    ? gate.supabase.from("studio_services").update(row).eq("id", id).select("id, name, rate_paise").single()
    : gate.supabase.from("studio_services").insert(row).select("id, name, rate_paise").single();
  const { data, error } = await q;

  if (error) {
    if (error.message.includes("duplicate key")) return { ok: false, error: `“${n.data}” is already in your services list.` };
    if (error.message.includes("studio_services") && error.message.includes("does not exist"))
      return { ok: false, error: "The services list is not set up yet — run supabase/migrations/20261210090000_invoice_folders_services.sql in Supabase." };
    return { ok: false, error: describeWriteError(error.message) };
  }

  revalidatePath("/admin/invoices");
  return { ok: true, id: data.id as string, name: data.name as string, ratePaise: Number(data.rate_paise ?? ratePaise) };
}

export async function deleteService(id: string): Promise<{ ok: boolean; error?: string }> {
  const gate = await editor();
  if ("error" in gate) return { ok: false, error: gate.error };
  const { error } = await gate.supabase.from("studio_services").delete().eq("id", id);
  if (error) return { ok: false, error: describeWriteError(error.message) };
  revalidatePath("/admin/invoices");
  return { ok: true };
}
