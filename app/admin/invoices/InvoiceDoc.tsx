import { formatPaise } from "@/lib/money";
import { company, formatAddress, missingCompanyFacts } from "@/lib/company";
import { INVOICE_LINE_KINDS, type Invoice, type InvoiceLine } from "@/lib/invoices";
import { InvoiceStatusPill } from "./InvoiceBits";

/**
 * The bill itself, as the customer sees it.
 *
 * Company facts render only when they exist in lib/company.ts — a null
 * renders as nothing, never as a plausible-looking placeholder. The missing
 * facts are listed for staff at the bottom, because a tax invoice without
 * a legal name, GSTIN and registered address is not a proper tax invoice.
 */

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function InvoiceDoc({
  invoice,
  lines,
  orderReference,
}: {
  invoice: Invoice;
  lines: InvoiceLine[];
  orderReference?: string | null;
}) {
  const isTaxInvoice = invoice.gst_paise > 0;
  const missing = missingCompanyFacts().filter((m) =>
    ["legalName", "gstin", "registeredAddress"].includes(m.field)
  );

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-ink-2">
      {/* header */}
      <div className="border-b border-line px-6 py-8 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="font-display text-[26px] leading-none text-bone">
              {company.legalName ?? company.brand}
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-ash">
              {company.registeredAddress
                ? formatAddress(company.registeredAddress)
                : "Registrations, licences and compliance"}
              {company.gstin ? (
                <>
                  <br />
                  GSTIN {company.gstin}
                </>
              ) : null}
              {company.supportEmail || company.supportPhone ? (
                <>
                  <br />
                  {[company.supportEmail, company.supportPhone].filter(Boolean).join(" · ")}
                </>
              ) : null}
            </p>
          </div>
          <div className="text-right">
            <p className="label text-brass">{isTaxInvoice ? "Tax invoice" : "Invoice"}</p>
            <p className="mt-2 font-mono text-[20px] text-bone tnum">{invoice.number}</p>
            <div className="mt-2 flex justify-end">
              <InvoiceStatusPill status={invoice.status} />
            </div>
          </div>
        </div>
      </div>

      {/* meta + billed to */}
      <div className="grid gap-8 border-b border-line px-6 py-6 sm:grid-cols-2 sm:px-8">
        <div>
          <p className="label mb-3 text-slate">Billed to</p>
          <p className="font-display text-[18px] text-bone">{invoice.billing_name}</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ash">
            {[invoice.billing_address, invoice.billing_phone, invoice.billing_email]
              .filter(Boolean)
              .join(" · ")}
            {invoice.billing_gstin ? (
              <>
                <br />
                GSTIN {invoice.billing_gstin}
              </>
            ) : null}
          </p>
        </div>
        <div>
          <dl className="flex flex-col gap-2 text-[13px]">
            <MetaRow label="Issued" value={fmtDate(invoice.issued_at ?? invoice.created_at)} />
            {invoice.due_date && <MetaRow label="Due" value={fmtDate(invoice.due_date)} />}
            {orderReference && <MetaRow label="Filing" value={orderReference} />}
            {invoice.paid_at && <MetaRow label="Paid" value={fmtDate(invoice.paid_at)} />}
            {invoice.payment_reference && (
              <MetaRow label="Payment ref" value={invoice.payment_reference} />
            )}
            {invoice.voided_at && <MetaRow label="Voided" value={fmtDate(invoice.voided_at)} />}
          </dl>
        </div>
      </div>

      {/* lines */}
      <div className="px-6 py-6 sm:px-8">
        <table className="w-full text-left">
          <thead>
            <tr className="label text-slate">
              <th className="pb-3 font-medium">Description</th>
              <th className="hidden pb-3 font-medium sm:table-cell">Kind</th>
              <th className="pb-3 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-t border-line text-[14px]">
                <td className="py-3 pr-4 text-bone">{l.description}</td>
                <td className="hidden py-3 pr-4 text-ash sm:table-cell">
                  {INVOICE_LINE_KINDS.find((k) => k.value === l.kind)?.label ?? l.kind}
                </td>
                <td className="py-3 text-right font-mono text-bone tnum">
                  {formatPaise(l.amount_paise)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* totals */}
        <dl className="ml-auto mt-6 w-full max-w-xs">
          <TotalRow label="Subtotal" value={formatPaise(invoice.subtotal_paise)} />
          {invoice.gst_rate_bps !== null && (
            <TotalRow
              label={`GST @ ${(invoice.gst_rate_bps / 100).toString()}%`}
              value={formatPaise(invoice.gst_paise)}
              note="On the professional fee only"
            />
          )}
          <TotalRow label="Total" value={formatPaise(invoice.total_paise)} strong />
        </dl>

        {invoice.notes && (
          <p className="mt-8 max-w-lg text-[13px] leading-relaxed text-ash">{invoice.notes}</p>
        )}

        {invoice.void_reason && (
          <p className="mt-6 rounded border border-rust/50 bg-rust/10 px-4 py-3 text-[13px] text-rust">
            Voided: {invoice.void_reason}
          </p>
        )}
      </div>

      {/* footer */}
      <div className="border-t border-line px-6 py-5 sm:px-8">
        <p className="text-[12px] leading-relaxed text-slate">
          Government fees are passed through at cost and shown on their own line. GST, where
          charged, applies to the professional fee only.
        </p>
        {missing.length > 0 && (
          <p className="mt-3 rounded border border-line-2 bg-ink/60 px-4 py-3 text-[12.5px] leading-relaxed text-ash">
            Staff note — this bill is missing what a proper tax invoice needs:{" "}
            {missing.map((m) => m.field).join(", ")}. Fill these in lib/company.ts before
            relying on it as a tax invoice.
          </p>
        )}
      </div>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-slate">{label}</dt>
      <dd className="font-mono text-bone tnum">{value}</dd>
    </div>
  );
}

function TotalRow({
  label,
  value,
  note,
  strong,
}: {
  label: string;
  value: string;
  note?: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 border-t border-line py-2.5 ${
        strong ? "border-line-2" : ""
      }`}
    >
      <dt className={`text-[13.5px] ${strong ? "text-bone" : "text-ash"}`}>
        {label}
        {note && <span className="ml-2 text-[11.5px] text-slate">{note}</span>}
      </dt>
      <dd
        className={`shrink-0 font-mono text-[14px] tnum ${strong ? "text-brass" : "text-bone"}`}
      >
        {value}
      </dd>
    </div>
  );
}
