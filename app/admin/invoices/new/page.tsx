import type { Metadata } from "next";
import { AdminGate } from "../../AdminGate";
import InvoiceEditor from "../InvoiceEditor";
import { blankInvoice, newId } from "@/lib/studio-invoice";
import { gate, loadFolders, loadServices, normalise, suggestNumber, todayIST } from "../load";

export const metadata: Metadata = { title: "New invoice", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** A fresh bill, numbered on from the last one this year — or a copy of an earlier bill (?from=id) with a new number and today's date. Opened from a folder view (?folder=id) it starts inside that folder. */
export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; folder?: string }>;
}) {
  const g = await gate();
  if (g.kind === "gate") return <AdminGate reason={g.reason} userId={g.userId} email={g.email} />;

  const date = todayIST();
  const { number, tableMissing } = await suggestNumber(g.supabase, date);
  let initial = blankInvoice(number, date);

  const { from = "", folder = "" } = await searchParams;
  let folderId: string | null = folder || null;

  if (from && !tableMissing) {
    const { data } = await g.supabase.from("studio_invoices").select("data, folder_id").eq("id", from).maybeSingle();
    if (data?.data) {
      const copy = normalise(data.data, number, date);
      initial = {
        ...copy,
        number,
        date,
        items: copy.items.map((it) => ({ ...it, id: newId() })),
        milestones: copy.milestones.map((m) => ({ ...m, id: newId() })),
      };
      /* A duplicate keeps the folder of the bill it came from unless the
         screen it was opened from says otherwise. */
      if (!folderId) folderId = (data.folder_id as string | null) ?? null;
    }
  }

  const { folders, missing: foldersMissing } = await loadFolders(g.supabase);
  const { services, missing: servicesMissing } = await loadServices(g.supabase);
  /* A folder id from a stale link points nowhere; treat it as no folder. */
  if (folderId && !folders.some((f) => f.id === folderId)) folderId = null;

  /* Saving a fresh bill is allowed for staff (it is an insert); the folder
     and services controls in the editor are shared structure, so they stay
     behind the admin line. */
  const { data: mayEdit } = await g.supabase.rpc("staff_can", { capability: "invoices" });

  return (
    <InvoiceEditor
      id={null}
      initial={initial}
      canSave={!tableMissing}
      saveBlockedReason={
        tableMissing
          ? "Saving is off until the studio_invoices table is set up (run supabase/migrations/20261101090000_studio_invoices.sql in Supabase). You can still fill in the bill and print it."
          : undefined
      }
      canManage={mayEdit !== false}
      folders={folders}
      services={services}
      initialFolderId={folderId}
      foldersMissing={foldersMissing}
      servicesMissing={servicesMissing}
    />
  );
}
