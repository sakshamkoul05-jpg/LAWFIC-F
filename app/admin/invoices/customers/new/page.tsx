import type { Metadata } from "next";
import Link from "next/link";
import { getStaffClient, Locked } from "../../../guard";
import CustomerForm from "../CustomerForm";

export const metadata: Metadata = {
  title: "New customer",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function NewCustomerPage() {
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

  return (
    <>
      <section className="border-b border-line bg-ink-2">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/admin/invoices/customers" className="label text-slate hover:text-ash">
              Customers
            </Link>
            <span className="label text-line">/</span>
            <p className="label text-brass">New customer</p>
          </div>
          <h1 className="mt-4 font-display text-[32px] leading-tight text-bone">
            Create a customer
          </h1>
          <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-ash">
            A billing contact for the bills that follow. Link them to a signed-in
            account later, once they have one — the bills stay attached either way.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <CustomerForm />
      </section>
    </>
  );
}
