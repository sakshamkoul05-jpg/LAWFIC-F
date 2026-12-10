import { INVOICE_STATUS_META, type InvoiceStatus } from "@/lib/invoices";

const TONE: Record<string, string> = {
  neutral: "border-line-2 text-ash",
  action: "border-brass/60 text-brass",
  good: "border-brass bg-brass text-ink",
  bad: "border-rust/50 bg-rust/10 text-rust",
};

export function InvoiceStatusPill({ status }: { status: InvoiceStatus }) {
  const meta = INVOICE_STATUS_META[status];
  return (
    <span className={`label shrink-0 rounded-full border px-2.5 py-1 ${TONE[meta.tone]}`}>
      {meta.label}
    </span>
  );
}
