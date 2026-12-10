import type { Metadata } from "next";
import Link from "next/link";
import { formatPaise } from "@/lib/money";
import type { Customer, Invoice } from "@/lib/invoices";
import { getStaffClient, Locked } from "../../guard";

export const metadata: Metadata = { title: "Customers", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const LIMIT = 200;

export default async function CustomersPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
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

  const sp = (await searchParams) ?? {};
  const q = (sp.q ?? "").trim();

  const [{ data: customerData }, { data: invoiceData }] = await Promise.all([
    supabase
      .from("customers")
      .select("*")
      .order("full_name", { ascending: true })
      .limit(LIMIT),
    supabase.from("invoices").select("id, customer_id, status, total_paise"),
  ]);

  const customers = (customerData ?? []) as Customer[];
  const invoices = (invoiceData ?? []) as Pick<
    Invoice,
    "id" | "customer_id" | "status" | "total_paise"
  >[];

  const rows = customers
    .map((c) => {
      const bills = invoices.filter((i) => i.customer_id === c.id);
      return {
        ...c,
        billCount: bills.length,
        outstanding: bills
          .filter((i) => i.status === "issued")
          .reduce((sum, i) => sum + i.total_paise, 0),
        collected: bills
          .filter((i) => i.status === "paid")
          .reduce((sum, i) => sum + i.total_paise, 0),
      };
    })
    .filter((c) => {
      if (!q) return true;
      const hay = [c.full_name, c.phone, c.email].filter(Boolean).join(" ").toLowerCase();
      return hay.includes(q.toLowerCase());
    });

  return (
    <>
      <section className="border-b border-line bg-ink-2">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/admin/invoices" className="label text-slate hover:text-ash">
              Invoices
            </Link>
            <span className="label text-line">/</span>
            <p className="label text-brass">Customers</p>
          </div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-[32px] leading-tight text-bone">Customers</h1>
              <p className="mt-2 text-[14px] text-ash">
                Everyone you bill. Open a customer to see every bill of theirs in one
                place.
              </p>
            </div>
            <Link
              href="/admin/invoices/customers/new"
              className="rounded-full bg-brass px-5 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-brass-hi"
            >
              New customer
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <form method="get" className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search by name, phone or email"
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
              href="/admin/invoices/customers"
              className="text-[13px] text-slate hover:text-ash"
            >
              Clear
            </Link>
          )}
        </form>

        {rows.length === 0 ? (
          <p className="mt-8 rounded-lg border border-line bg-ink-2 px-6 py-16 text-center text-[15px] text-ash">
            {q ? "No customers match that search." : "No customers yet. Create the first one."}
          </p>
        ) : (
          <div className="mt-8 flex flex-col gap-px overflow-hidden rounded-lg border border-line bg-line">
            {rows.map((c) => (
              <Link
                key={c.id}
                href={`/admin/invoices/customers/${c.id}`}
                className="block bg-ink-2 px-6 py-5 transition-colors hover:bg-ink"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-[18px] leading-snug text-bone">
                      {c.full_name}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-slate">
                      {[c.phone, c.email].filter(Boolean).join(" · ") || "No contact details"}
                    </p>
                  </div>
                  <div className="flex items-center gap-6 text-right">
                    <div>
                      <p className="label text-slate">Bills</p>
                      <p className="mt-0.5 font-mono text-[14px] text-bone tnum">
                        {c.billCount}
                      </p>
                    </div>
                    <div>
                      <p className="label text-slate">Outstanding</p>
                      <p className="mt-0.5 font-mono text-[14px] text-bone tnum">
                        {formatPaise(c.outstanding)}
                      </p>
                    </div>
                    <div>
                      <p className="label text-slate">Collected</p>
                      <p className="mt-0.5 font-mono text-[14px] text-bone tnum">
                        {formatPaise(c.collected)}
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
