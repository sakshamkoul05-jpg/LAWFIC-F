import type { Metadata } from "next";
import Link from "next/link";
import { AdminGate } from "../../AdminGate";
import InvoiceEditor from "../InvoiceEditor";
import { gate, loadFolders, loadServices, normalise, todayIST } from "../load";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** An issued bill, reopened for editing, printing again or duplicating. */
export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const g = await gate();
  if (g.kind === "gate") return <AdminGate reason={g.reason} userId={g.userId} email={g.email} />;

  const { id } = await params;
  const { data } = /^[0-9a-f-]{36}$/i.test(id)
    ? await g.supabase.from("studio_invoices").select("id, number, issue_date, data, folder_id").eq("id", id).maybeSingle()
    : { data: null };

  if (!data) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-[24px] font-bold text-foreground">Invoice not found</h1>
        <p className="mt-2 text-[14px] text-muted-foreground">It may have been deleted.</p>
        <Link href="/admin/invoices" className="mt-4 inline-block text-[13.5px] text-primary hover:underline">
          Back to invoices
        </Link>
      </div>
    );
  }

  const { folders, missing: foldersMissing } = await loadFolders(g.supabase);
  const { services, missing: servicesMissing } = await loadServices(g.supabase);

  /* Staff may open and print any bill, and may create new ones, but an
     existing bill is admin's to change. `!== false` rather than `=== true`:
     a null (roles migration not run yet) must not lock the page shut. */
  const { data: mayEdit } = await g.supabase.rpc("staff_can", { capability: "invoices" });
  const canEdit = mayEdit !== false;

  const initial = normalise(data.data ?? {}, data.number as string, (data.issue_date as string) ?? todayIST());
  return (
    <InvoiceEditor
      key={data.id as string}
      id={data.id as string}
      initial={initial}
      canSave={canEdit}
      saveBlockedReason={
        canEdit
          ? undefined
          : "Staff accounts can create invoices, but not change a bill that already exists. Ask an admin or owner to edit this one — you can still print it or duplicate it."
      }
      canManage={canEdit}
      folders={folders}
      services={services}
      initialFolderId={(data.folder_id as string | null) ?? null}
      foldersMissing={foldersMissing}
      servicesMissing={servicesMissing}
    />
  );
}
