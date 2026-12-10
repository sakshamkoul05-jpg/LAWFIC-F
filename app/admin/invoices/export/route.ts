import { exportFileName, invoicesCsv, type ExportRow } from "@/lib/invoice-export";
import { exportFolderName, gate } from "../load";

export const dynamic = "force-dynamic";

/**
 * GET /admin/invoices/export — the list as a CSV file.
 *
 * ?folder=id exports one folder, ?q= carries the search the screen is
 * showing, so the file is exactly what is on the table. Staff only, same
 * gate as every other invoice action: the rows carry client names.
 */
export async function GET(request: Request) {
  const g = await gate();
  if (g.kind === "gate") {
    return new Response("Sign in to the back office first.", { status: 401, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  const url = new URL(request.url);
  const folderId = url.searchParams.get("folder") || null;
  const term = (url.searchParams.get("q") ?? "").trim().replace(/[%,()]/g, " ").slice(0, 60);

  let query = g.supabase
    .from("studio_invoices")
    .select("number, issue_date, client_name, service, total_paise, folder_id, studio_invoice_folders(name)")
    .order("issue_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(5000);
  if (folderId) query = query.eq("folder_id", folderId);
  if (term) query = query.or(`client_name.ilike.%${term}%,number.ilike.%${term}%,service.ilike.%${term}%`);

  const { data, error } = await query;
  if (error) {
    const missing = /studio_invoices|studio_invoice_folders|does not exist|schema cache/i.test(error.message);
    return new Response(missing ? "The invoices table is not set up yet." : error.message, {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  type Joined = {
    number: string;
    issue_date: string;
    client_name: string;
    service: string;
    total_paise: number;
    folder_id: string | null;
    studio_invoice_folders: { name: string } | { name: string }[] | null;
  };

  const rows: ExportRow[] = ((data ?? []) as Joined[]).map((r) => {
    const joined = Array.isArray(r.studio_invoice_folders) ? r.studio_invoice_folders[0] : r.studio_invoice_folders;
    return {
      number: r.number ?? "",
      date: r.issue_date ?? "",
      client: r.client_name ?? "",
      service: r.service ?? "",
      folder: joined?.name ?? "",
      totalPaise: Number(r.total_paise ?? 0),
    };
  });

  const folderName = folderId ? await exportFolderName(g.supabase, folderId) : null;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const file = exportFileName(folderName, today);

  return new Response(invoicesCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "no-store",
    },
  });
}
