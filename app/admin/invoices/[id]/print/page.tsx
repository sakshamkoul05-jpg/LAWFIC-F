import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Invoice, InvoiceLine } from "@/lib/invoices";
import { getStaffClient, Locked } from "../../../guard";
import InvoiceDoc from "../../InvoiceDoc";
import PrintButton from "./PrintButton";

export const metadata: Metadata = { title: "Print bill", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PrintInvoicePage({ params }: PageProps<"/admin/invoices/[id]/print">) {
  const { id } = await params;

  const supabase = await getStaffClient();
  if (!supabase) {
    return (
      <Locked
        title="Sign in"
        body="Invoices are part of the back office and need a staff account."
        signIn
      />
    );
  }

  const [{ data: invoiceData }, { data: lineData }] = await Promise.all([
    supabase.from("invoices").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("invoice_lines")
      .select("*")
      .eq("invoice_id", id)
      .order("sort_order", { ascending: true }),
  ]);

  if (!invoiceData) notFound();
  const invoice = invoiceData as Invoice;
  const lines = (lineData ?? []) as InvoiceLine[];

  let orderReference: string | null = null;
  if (invoice.order_id) {
    const { data: order } = await supabase
      .from("service_orders")
      .select("reference")
      .eq("id", invoice.order_id)
      .maybeSingle();
    orderReference = (order?.reference as string | null) ?? null;
  }

  return (
    <>
      <style>{`@media print { .no-print { display: none !important; } }`}</style>
      <section className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <div className="no-print mb-6 flex flex-wrap items-center gap-3">
          <Link
            href={`/admin/invoices/${invoice.id}`}
            className="label text-slate hover:text-ash"
          >
            ← Back to {invoice.number}
          </Link>
          <span className="flex-1" />
          <PrintButton />
        </div>
        <InvoiceDoc invoice={invoice} lines={lines} orderReference={orderReference} />
      </section>
    </>
  );
}
