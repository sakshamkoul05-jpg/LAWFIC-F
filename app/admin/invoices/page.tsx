import type { Metadata } from "next";
import Link from "next/link";
import { formatPaise } from "@/lib/money";
import {
  INVOICE_STATUS_META,
  INVOICE_STATUSES,
  type Invoice,
  type InvoiceStatus,
} from "@/lib/invoices";
import { getStaffClient, Locked } from "../guard";
import { InvoiceStatusPill } from "./InvoiceBits";

export const metadata: Metadata = { title: "Invoices", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const LIMIT = 200;

type Row = Invoice & {
  customers: { full_name: string | null; phone: string | null } | null;
};

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; status?: string }>;
}) {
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

  const sp = (await searchParams) ?? {};
  const q = (sp.q ?? "").trim();
  const status: "all" | InvoiceStatus =
    sp.status === "all" || ([...INVOICE_STATUSES] as string[]).includes(sp.status ?? "")
      ? (sp.status as "all" | InvoiceStatus)
      : "all";

  const { data } = await supabase
    .from("invoices")
    .select("*, customers(full_name, phone)")
    .order("created_at", { ascending: false })
    .limit(LIMIT);

  const all = ((data ?? []) as Row[]).map((r) => ({
    ...r,
    customer_name: r.customers?.full_name ?? r.billing_name,
    customer_phone: r.customers?.phone ?? r.billing_phone,
  }));

  // Search runs over the loaded rows: number, customer, phone, billed-to
  // name. The back office is small; the 200-row cap keeps this honest.
  const rows = all.filter((r) => {
    if (status !== "all" && r.status !== status) return false;
    if (!q) return true;
    const hay = [r.number, r.customer_name, r.customer_phone, r.billing_name]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  const outstanding = all
    .filter((r) => r.status === "issued")
    .reduce((sum, r) => sum + r.total_paise, 0);
  const collected = all
    .filter((r) => r.status === "paid")
    .reduce((sum, r) => sum + r.total_paise, 0);
  const drafts = all.filter((r) => r.status === "draft").length;

  return (
    <>
      <section className="border-b border-line bg-ink-2">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/admin" className="label text-slate hover:text-ash">
              Back office
            </Link>
            <span className="label text-line">/</span>
            <p className="label text-brass">Invoices</p>
          </div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-[32px] leading-tight text-bone">Bills</h1>
              <p className="mt-2 text-[14px] text-ash">
                Every bill, searchable. A bill is a record now — it stays findable after
                it is sent.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/admin/invoices/customers"
                className="rounded-full border border-line-2 px-5 py-2 text-[13px] text-ash transition-colors hover:border-line-3 hover:text-bone"
              >
                Customers
              </Link>
              <Link
                href="/admin/invoices/new"
                className="rounded-full bg-brass px-5 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-brass-hi"
              >
                New bill
              </Link>
            </div>
          </div>

          <dl className="mt-8 flex gap-8">
            <Stat label="Outstanding" value={formatPaise(outstanding)} />
            <Stat label="Collected" value={formatPaise(collected)} />
            <Stat label="Drafts" value={String(drafts)} />
            <Stat label="Bills" value={String(all.length)} />
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        {/* search + status filter */}
        <form method="get" className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="status" value={status} />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search by bill number, customer or phone"
            className="min-w-0 flex-1 rounded border border-line-2 bg-ink/60 px-4 py-2.5 text-[14px] text-bone outline-none focus:border-brass-lo placeholder:text-slate/60"
          />
          <button
            type="submit"
            className="rounded-full bg-brass px-5 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-brass-hi"
          >
            Search
          </button>
          {q && (
            <Link
              href="/admin/invoices"
              className="text-[13px] text-slate hover:text-ash"
            >
              Clear
            </Link>
          )}
        </form>

        <div className="mt-5 flex flex-wrap gap-2">
          {(["all", ...INVOICE_STATUSES] as const).map((s) => {
            const active = s === status;
            const label = s === "all" ? "All" : INVOICE_STATUS_META[s].label;
            const href =
              s === "all"
                ? `/admin/invoices${q ? `?q=${encodeURIComponent(q)}` : ""}`
                : `/admin/invoices?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
            return (
              <Link
                key={s}
                href={href}
                className={`rounded-full px-4 py-1.5 text-[13px] transition-colors ${
                  active
                    ? "bg-brass text-ink"
                    : "border border-line-2 text-ash hover:border-line-3 hover:text-bone"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </div>

        {rows.length === 0 ? (
          <p className="mt-8 rounded-lg border border-line bg-ink-2 px-6 py-16 text-center text-[15px] text-ash">
            {q || status !== "all"
              ? "No bills match that search."
              : "No bills yet. Create the first one."}
          </p>
        ) : (
          <div className="mt-8 flex flex-col gap-px overflow-hidden rounded-lg border border-line bg-line">
            {rows.map((r) => (
              <Link
                key={r.id}
                href={`/admin/invoices/${r.id}`}
                className="block bg-ink-2 px-6 py-5 transition-colors hover:bg-ink"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[12px] tracking-[0.08em] text-slate">
                      {r.number}
                    </p>
                    <p className="mt-1 font-display text-[18px] leading-snug text-bone">
                      {r.customer_name}
                      {r.customer_phone ? (
                        <span className="ml-2 font-sans text-[13px] text-ash">
                          {r.customer_phone}
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-slate">
                      {fmtDate(r.created_at)}
                      {r.order_id ? " · linked to a filing" : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-[14px] text-bone tnum">
                      {formatPaise(r.total_paise)}
                    </span>
                    <InvoiceStatusPill status={r.status} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {all.length >= LIMIT && (
          <p className="mt-4 text-[12.5px] text-slate">
            Showing the latest {LIMIT} bills — search to narrow down.
          </p>
        )}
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
