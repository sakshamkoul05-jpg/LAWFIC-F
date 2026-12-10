import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPaise } from "@/lib/money";
import type { Customer, Invoice } from "@/lib/invoices";
import { getStaffClient, Locked } from "../../../guard";
import { InvoiceStatusPill } from "../../InvoiceBits";
import CustomerForm from "../CustomerForm";

export const metadata: Metadata = { title: "Customer", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/admin/invoices/customers/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Customer ${id.slice(0, 8)}`, robots: { index: false, follow: false } };
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function CustomerPage({
  params,
}: PageProps<"/admin/invoices/customers/[id]">) {
  const { id } = await params;

  const supabase = await getStaffClient();
  if (!supabase) {
    return (
      <Locked
        title="Sign in"
        body="Customers are part of the back office and need a staff account."
        signIn
      />
    );
  }

  const [{ data: customerData }, { data: invoiceData }] = await Promise.all([
    supabase.from("customers").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("invoices")
      .select("*")
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!customerData) notFound();
  const customer = customerData as Customer;
  const invoices = (invoiceData ?? []) as Invoice[];

  const outstanding = invoices
    .filter((i) => i.status === "issued")
    .reduce((sum, i) => sum + i.total_paise, 0);
  const collected = invoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + i.total_paise, 0);

  return (
    <>
      <section className="border-b border-line bg-ink-2">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/admin/invoices/customers" className="label text-slate hover:text-ash">
              Customers
            </Link>
            <span className="label text-line">/</span>
            <p className="label text-brass">Customer</p>
          </div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-[32px] leading-tight text-bone">
                {customer.full_name}
              </h1>
              <p className="mt-2 text-[14px] text-ash">
                {[customer.phone, customer.email].filter(Boolean).join(" · ") ||
                  "No contact details"}
                {customer.gstin ? ` · GSTIN ${customer.gstin}` : ""}
              </p>
            </div>
            <Link
              href={`/admin/invoices/new?customer=${customer.id}`}
              className="rounded-full bg-brass px-5 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-brass-hi"
            >
              New bill for {customer.full_name.split(" ")[0]}
            </Link>
          </div>

          <dl className="mt-8 flex gap-8">
            <Stat label="Bills" value={String(invoices.length)} />
            <Stat label="Outstanding" value={formatPaise(outstanding)} />
            <Stat label="Collected" value={formatPaise(collected)} />
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        {/* their bills */}
        <p className="label mb-4 text-brass">Their bills</p>
        {invoices.length === 0 ? (
          <p className="rounded-lg border border-line bg-ink-2 px-6 py-12 text-center text-[15px] text-ash">
            No bills for this customer yet.
          </p>
        ) : (
          <div className="flex flex-col gap-px overflow-hidden rounded-lg border border-line bg-line">
            {invoices.map((i) => (
              <Link
                key={i.id}
                href={`/admin/invoices/${i.id}`}
                className="block bg-ink-2 px-6 py-4 transition-colors hover:bg-ink"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[12px] tracking-[0.08em] text-slate">
                      {i.number}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-slate">{fmtDate(i.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-[14px] text-bone tnum">
                      {formatPaise(i.total_paise)}
                    </span>
                    <InvoiceStatusPill status={i.status} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* edit the customer */}
        <div className="mt-12">
          <p className="label mb-4 text-brass">Edit customer</p>
          <CustomerForm customer={customer} />
        </div>
      </section>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="label text-slate">{label}</dt>
      <dd className="mt-1.5 font-mono text-[18px] text-bone tnum">{value}</dd>
    </div>
  );
}
