import type { Metadata } from "next";
import Link from "next/link";
import { getService } from "@/lib/services";
import { getStaffClient, Locked } from "../../guard";
import NewInvoiceForm from "./NewInvoiceForm";

export const metadata: Metadata = { title: "New bill", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams?: Promise<{ customer?: string; order?: string }>;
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
  const preselectedCustomerId = sp.customer ?? null;
  const orderId = sp.order ?? null;

  const { data: customerData } = await supabase
    .from("customers")
    .select("id, full_name, phone")
    .order("full_name", { ascending: true });

  const customers = (customerData ?? []) as {
    id: string;
    full_name: string;
    phone: string | null;
  }[];

  // Prefill the lines from a quoted order, when staff start a bill from one.
  let suggestedLines: { kind: "government" | "professional"; description: string; amountRupees: number }[] = [];
  let orderRef: string | null = null;

  if (orderId) {
    const { data: order } = await supabase
      .from("service_orders")
      .select("id, reference, service_slug, government_fee_paise, professional_fee_paise")
      .eq("id", orderId)
      .maybeSingle();

    if (order) {
      const service = getService(order.service_slug as string);
      const govt = Math.round(((order.government_fee_paise as number | null) ?? 0) / 100);
      const prof = Math.round(((order.professional_fee_paise as number | null) ?? 0) / 100);
      if (govt > 0) {
        suggestedLines.push({
          kind: "government",
          description: `Government fee — ${service?.name ?? (order.service_slug as string)}`,
          amountRupees: govt,
        });
      }
      if (prof > 0) {
        suggestedLines.push({
          kind: "professional",
          description: `Professional fee — ${service?.name ?? (order.service_slug as string)}`,
          amountRupees: prof,
        });
      }
      orderRef = order.reference as string;
    }
  }

  return (
    <>
      <section className="border-b border-line bg-ink-2">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/admin/invoices" className="label text-slate hover:text-ash">
              Invoices
            </Link>
            <span className="label text-line">/</span>
            <p className="label text-brass">New bill</p>
          </div>
          <h1 className="mt-4 font-display text-[32px] leading-tight text-bone">
            Create a bill
          </h1>
          <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-ash">
            Pick the customer, add the lines, and save it as a draft. A draft can be
            edited freely; issuing it locks it in.
            {orderRef ? ` Lines prefilled from filing ${orderRef}.` : ""}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <NewInvoiceForm
          customers={customers}
          preselectedCustomerId={preselectedCustomerId}
          suggestedLines={suggestedLines}
          orderId={orderId}
        />
      </section>
    </>
  );
}
