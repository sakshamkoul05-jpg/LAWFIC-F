import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPaise } from "@/lib/money";
import {
  INVOICE_STATUS_META,
  type Customer,
  type Invoice,
  type InvoiceLine,
} from "@/lib/invoices";
import { getStaffClient, Locked } from "../../guard";
import InvoiceDoc from "../InvoiceDoc";
import { InvoiceStatusPill } from "../InvoiceBits";
import InvoiceActions from "./InvoiceActions";
import InvoiceEditForm from "./InvoiceEditForm";

export const metadata: Metadata = { title: "Bill", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/admin/invoices/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Bill ${id.slice(0, 8)}`, robots: { index: false, follow: false } };
}

export default async function InvoicePage({ params }: PageProps<"/admin/invoices/[id]">) {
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

  const { data: customerData } = await supabase
    .from("customers")
    .select("*")
    .eq("id", invoice.customer_id)
    .maybeSingle();
  const customer = (customerData ?? null) as Customer | null;

  let orderReference: string | null = null;
  if (invoice.order_id) {
    const { data: order } = await supabase
      .from("service_orders")
      .select("reference")
      .eq("id", invoice.order_id)
      .maybeSingle();
    orderReference = (order?.reference as string | null) ?? null;
  }

  const meta = INVOICE_STATUS_META[invoice.status];

  return (
    <>
      <section className="border-b border-line bg-ink-2">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/admin/invoices" className="label text-slate hover:text-ash">
              Invoices
            </Link>
            <span className="label text-line">/</span>
            <p className="label font-mono text-brass">{invoice.number}</p>
          </div>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-[32px] leading-tight text-bone">
                  {invoice.number}
                </h1>
                <InvoiceStatusPill status={invoice.status} />
              </div>
              <p className="mt-2 text-[14px] text-ash">
                {meta.blurb} · {formatPaise(invoice.total_paise)} ·{" "}
                {customer ? (
                  <Link
                    href={`/admin/invoices/customers/${customer.id}`}
                    className="text-brass hover:text-brass-hi"
                  >
                    {customer.full_name}
                  </Link>
                ) : (
                  invoice.billing_name
                )}
              </p>
            </div>
            <Link
              href={`/admin/invoices/${invoice.id}/print`}
              className="rounded-full border border-line-2 px-5 py-2 text-[13px] text-ash transition-colors hover:border-line-3 hover:text-bone"
            >
              Print
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <InvoiceDoc invoice={invoice} lines={lines} orderReference={orderReference} />

        <div className="mt-10">
          <InvoiceActions invoice={invoice} />
        </div>

        {invoice.status === "draft" && (
          <div className="mt-10">
            <p className="label mb-4 text-brass">Edit this draft</p>
            <InvoiceEditForm invoice={invoice} lines={lines} />
          </div>
        )}
      </section>
    </>
  );
}
