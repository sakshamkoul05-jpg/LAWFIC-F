import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatINR, formatInvoiceDate } from "@/lib/studio-invoice";
import { AdminGate } from "../AdminGate";
import FolderBar from "./FolderBar";
import MoveToFolder from "./MoveToFolder";
import { folderCounts, loadFolders } from "./load";

export const metadata: Metadata = {
  title: "Invoices",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

/**
 * Every bill the studio has issued — websites, apps, marketing and the rest —
 * newest first, in folders by customer or brand, with a search box.
 * "New invoice" opens the editor; "Export CSV" downloads what is on screen.
 */

type Row = {
  id: string;
  number: string;
  issue_date: string;
  client_name: string;
  service: string;
  total_paise: number;
  folder_id: string | null;
};

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; folder?: string }>;
}) {
  const supabase = await createClient();
  if (!supabase) return <AdminGate reason="not-connected" />;

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return <AdminGate reason="signed-out" />;

  const { data: staff } = await supabase.rpc("is_staff");
  if (!staff) return <AdminGate reason="not-staff" userId={auth.user.id} email={auth.user.email} />;

  const { q = "", folder = "" } = await searchParams;
  const term = q.trim().replace(/[%,()]/g, " ").slice(0, 60);
  const folderId = folder || null;

  /* Staff can open, search, export and create; moving a bill between
     folders and shaping the folder bar itself is admin's. `!== false` so a
     null (roles migration not run yet) leaves the page as it was. */
  const { data: mayEdit } = await supabase.rpc("staff_can", { capability: "invoices" });
  const canManage = mayEdit !== false;

  const { folders, missing } = await loadFolders(supabase);
  const { counts, total } = missing ? { counts: {}, total: 0 } : await folderCounts(supabase);
  const current = folderId ? (folders.find((f) => f.id === folderId) ?? null) : null;

  let query = supabase
    .from("studio_invoices")
    .select("id, number, issue_date, client_name, service, total_paise, folder_id")
    .order("issue_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(300);
  if (folderId && !missing) query = query.eq("folder_id", folderId);
  if (term) query = query.or(`client_name.ilike.%${term}%,number.ilike.%${term}%,service.ilike.%${term}%`);
  const { data, error } = await query;
  const rows = (data ?? []) as Row[];
  const missingInvoices = !!error && /studio_invoices|does not exist|schema cache/i.test(error.message);

  const sum = rows.reduce((s, r) => s + Number(r.total_paise || 0), 0);

  const exportHref = () => {
    const p = new URLSearchParams();
    if (folderId) p.set("folder", folderId);
    if (term) p.set("q", term);
    const s = p.toString();
    return s ? `/admin/invoices/export?${s}` : "/admin/invoices/export";
  };
  const newHref = () => {
    const p = new URLSearchParams();
    if (folderId) p.set("folder", folderId);
    const s = p.toString();
    return s ? `/admin/invoices/new?${s}` : "/admin/invoices/new";
  };
  const here = folderId ? (current?.name ?? null) : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-bold text-foreground">Invoices</h1>
          <p className="mt-1 text-[13.5px] text-muted-foreground">
            {here ? (
              <>
                Folder <span className="text-foreground">{here}</span> — bills for this {current?.kind === "brand" ? "brand" : "customer"}, in the LAWFIC invoice design.
              </>
            ) : (
              "Bills for websites, apps, marketing and the studio’s other work, in the LAWFIC invoice design."
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={exportHref()}
            className="rounded-lg border border-border px-4 py-2 text-[13.5px] text-foreground transition-colors hover:border-border-3"
            title="Download what is on this screen as a spreadsheet"
          >
            Export CSV
          </a>
          <Link href={newHref()} className="rounded-lg bg-primary px-4 py-2 text-[13.5px] font-medium text-background hover:opacity-90">
            New invoice
          </Link>
        </div>
      </div>

      {missingInvoices ? (
        <div className="mt-8 rounded-2xl border border-border px-5 py-6">
          <p className="text-[14px] text-foreground">Saving invoices needs one table that isn’t set up yet.</p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            Run{" "}
            <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[12px]">supabase/migrations/20261101090000_studio_invoices.sql</code> in
            the Supabase SQL editor, then reload. Until then you can still make and print a bill from “New invoice”; it just won’t be saved.
          </p>
        </div>
      ) : error ? (
        <p className="mt-8 font-mono text-[12px] text-destructive">{error.message}</p>
      ) : (
        <>
          <FolderBar folders={folders} counts={counts} total={total} current={folderId} query={term} missing={missing} canManage={canManage} />

          <form className="mt-5 flex gap-2" action="/admin/invoices">
            <input
              name="q"
              defaultValue={q}
              placeholder="Search by client, number or service"
              className="w-full max-w-sm rounded-lg border border-border bg-background px-3 py-2 text-[13.5px] text-foreground outline-none focus:border-primary/60"
            />
            {folderId && <input type="hidden" name="folder" value={folderId} />}
            <button className="rounded-lg border border-border px-3 py-2 text-[13px] text-foreground hover:border-border-3">Search</button>
            {(q || folderId) && (
              <Link href="/admin/invoices" className="self-center text-[13px] text-muted-foreground hover:text-foreground">
                Clear
              </Link>
            )}
          </form>

          {rows.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-border px-5 py-10 text-center">
              <p className="text-[14px] text-foreground">
                {q ? "No invoices match that search." : folderId ? "No invoices in this folder yet." : "No invoices yet."}
              </p>
              {!q && (
                <Link href={newHref()} className="mt-3 inline-block text-[13.5px] text-primary hover:underline">
                  Make the first one
                </Link>
              )}
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto rounded-2xl border border-border">
              <table className="w-full min-w-[860px] text-left text-[13.5px]">
                <thead className="bg-surface-2 text-[12px] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Number</th>
                    <th className="px-4 py-2.5 font-medium">Date</th>
                    <th className="px-4 py-2.5 font-medium">Client</th>
                    <th className="px-4 py-2.5 font-medium">Service</th>
                    <th className="px-4 py-2.5 font-medium">Folder</th>
                    <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium text-foreground">
                        <Link href={`/admin/invoices/${r.id}`} className="hover:text-primary">
                          {r.number}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatInvoiceDate(r.issue_date)}</td>
                      <td className="px-4 py-3 text-foreground">{r.client_name || "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.service}</td>
                      <td className="px-4 py-3">
                        <MoveToFolder invoiceId={r.id} folderId={r.folder_id} folders={folders} canManage={canManage} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-foreground">{formatINR(Number(r.total_paise))}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link href={`/admin/invoices/${r.id}`} className="text-[12.5px] text-primary hover:underline">
                          Open
                        </Link>
                        <Link
                          href={`/admin/invoices/${r.id}?print=1`}
                          target="_blank"
                          rel="noopener"
                          className="ml-3 text-[12.5px] text-muted-foreground hover:text-foreground"
                          title="Opens the bill and brings up Save as PDF"
                        >
                          PDF
                        </Link>
                        <Link href={`/admin/invoices/new?from=${r.id}`} className="ml-3 text-[12.5px] text-muted-foreground hover:text-foreground">
                          Duplicate
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border bg-surface-2 text-[12.5px] text-muted-foreground">
                    <td className="px-4 py-2.5" colSpan={5}>
                      {rows.length} invoice{rows.length === 1 ? "" : "s"}
                      {q ? " matching" : ""}
                      {folderId ? " in this folder" : ""}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-foreground">{formatINR(sum)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
