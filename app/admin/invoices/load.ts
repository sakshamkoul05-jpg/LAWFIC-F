import { createClient } from "@/lib/supabase/server";
import { blankInvoice, nextInvoiceNumber, type InvoiceData } from "@/lib/studio-invoice";

/**
 * Shared by the new and edit pages: the gate, and what the editor starts from.
 */

export type Gate =
  | { kind: "gate"; reason: "not-connected" | "signed-out" | "not-staff"; userId?: string; email?: string }
  | { kind: "ok"; supabase: NonNullable<Awaited<ReturnType<typeof createClient>>> };

export async function gate(): Promise<Gate> {
  const supabase = await createClient();
  if (!supabase) return { kind: "gate", reason: "not-connected" };
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { kind: "gate", reason: "signed-out" };
  const { data: staff } = await supabase.rpc("is_staff");
  if (!staff) return { kind: "gate", reason: "not-staff", userId: auth.user.id, email: auth.user.email };
  return { kind: "ok", supabase };
}

/** Today in India, as YYYY-MM-DD. */
export function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

/** Fill in any field an older saved bill is missing, so the editor never meets undefined. */
export function normalise(raw: Partial<InvoiceData>, fallbackNumber: string, fallbackDate: string): InvoiceData {
  const base = blankInvoice(raw.number || fallbackNumber, raw.date || fallbackDate, raw.service ?? "website");
  return {
    ...base,
    ...raw,
    client: { ...base.client, ...(raw.client ?? {}) },
    issuer: { ...base.issuer, ...(raw.issuer ?? {}) },
    items: raw.items?.length ? raw.items : base.items,
    inclusions: raw.inclusions ?? base.inclusions,
    milestones: raw.milestones ?? base.milestones,
  } as InvoiceData;
}

export async function suggestNumber(supabase: Extract<Gate, { kind: "ok" }>["supabase"], date: string) {
  const year = Number(date.slice(0, 4));
  const { data, error } = await supabase.from("studio_invoices").select("number").like("number", `LF/INV/${year}/%`).limit(2000);
  return { number: nextInvoiceNumber((data ?? []).map((r) => r.number as string), year), tableMissing: !!error };
}

/* ── folders and the services catalogue ─────────────────────────────────── */

export type Folder = { id: string; name: string; kind: "customer" | "brand" };
export type CatalogService = { id: string; name: string; ratePaise: number };

/** The folders the invoice bar shows. `missing` means the migration has not been run — the pages say so instead of showing an empty bar as if there were no folders ever. */
export async function loadFolders(supabase: Extract<Gate, { kind: "ok" }>["supabase"]): Promise<{ folders: Folder[]; missing: boolean }> {
  const { data, error } = await supabase
    .from("studio_invoice_folders")
    .select("id, name, kind")
    .order("kind")
    .order("name");
  if (error) return { folders: [], missing: /studio_invoice_folders|does not exist|schema cache/i.test(error.message) };
  return { folders: (data ?? []) as Folder[], missing: false };
}

/** The services LAWFIC offers, for "Add service" in the editor. */
export async function loadServices(supabase: Extract<Gate, { kind: "ok" }>["supabase"]): Promise<{ services: CatalogService[]; missing: boolean }> {
  const { data, error } = await supabase.from("studio_services").select("id, name, rate_paise").order("name");
  if (error) return { services: [], missing: /studio_services|does not exist|schema cache/i.test(error.message) };
  return { services: ((data ?? []) as { id: string; name: string; rate_paise: number }[]).map((s) => ({ id: s.id, name: s.name, ratePaise: Number(s.rate_paise) })), missing: false };
}

/** How many bills exist overall and in each folder, for the counts on the bar. One column, no joins. */
export async function folderCounts(supabase: Extract<Gate, { kind: "ok" }>["supabase"]): Promise<{ counts: Record<string, number>; total: number }> {
  const { data } = await supabase.from("studio_invoices").select("folder_id").limit(5000);
  const counts: Record<string, number> = {};
  const rows = (data ?? []) as { folder_id: string | null }[];
  for (const r of rows) {
    if (r.folder_id) counts[r.folder_id] = (counts[r.folder_id] ?? 0) + 1;
  }
  return { counts, total: rows.length };
}

/** The folder's own name, for the exported file's name. */
export async function exportFolderName(supabase: Extract<Gate, { kind: "ok" }>["supabase"], folderId: string): Promise<string | null> {
  const { data } = await supabase.from("studio_invoice_folders").select("name").eq("id", folderId).maybeSingle();
  return (data?.name as string) ?? null;
}
