"use client";

import { useState, useTransition } from "react";
import { issueInvoice, recordInvoicePaid, voidInvoice } from "../actions";
import type { Invoice } from "@/lib/invoices";

/**
 * What staff can do to a bill, by status.
 *
 * Draft → issue it, or void it. Issued → mark it paid, or void it. Paid and
 * void are terminal: a paid bill is corrected with a credit note, not by
 * editing (that is a follow-up, not a button here).
 */
export default function InvoiceActions({ invoice }: { invoice: Invoice }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [showVoid, setShowVoid] = useState(false);

  function run(
    action: (fd: FormData) => Promise<{ error?: string; ok?: boolean }>,
    fd: FormData
  ) {
    setError("");
    start(async () => {
      const res = await action(fd);
      if (res?.error) setError(res.error);
      else setShowVoid(false);
    });
  }

  if (invoice.status === "paid") {
    return (
      <p className="text-[14px] text-ash">
        Paid
        {invoice.paid_at ? ` on ${new Date(invoice.paid_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}` : ""}
        {invoice.payment_reference ? ` · ref ${invoice.payment_reference}` : ""}. A paid
        bill cannot be edited or voided — a correction needs a credit note.
      </p>
    );
  }

  if (invoice.status === "void") {
    return (
      <p className="text-[14px] text-rust">
        Void{invoice.void_reason ? `: ${invoice.void_reason}` : ""}. This bill is kept
        for the record. Create a new bill instead of editing it.
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {invoice.status === "draft" && (
          <form
            action={(fd) => {
              fd.set("invoiceId", invoice.id);
              run(issueInvoice, fd);
            }}
          >
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-brass px-5 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-brass-hi disabled:opacity-60"
            >
              {pending ? "Issuing…" : "Issue this bill"}
            </button>
          </form>
        )}

        {invoice.status === "issued" && (
          <form
            action={(fd) => {
              fd.set("invoiceId", invoice.id);
              run(recordInvoicePaid, fd);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              name="paymentReference"
              placeholder="Payment ref — UPI id, receipt no. (optional)"
              className="w-72 max-w-full rounded border border-line-2 bg-ink/60 px-3 py-2 text-[13px] text-bone outline-none focus:border-brass-lo placeholder:text-slate/60"
            />
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-brass px-5 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-brass-hi disabled:opacity-60"
            >
              {pending ? "Saving…" : "Mark paid"}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={() => setShowVoid((v) => !v)}
          className="rounded-full border border-line-2 px-5 py-2 text-[13px] text-ash transition-colors hover:border-rust/50 hover:text-rust"
        >
          {showVoid ? "Cancel" : "Void this bill"}
        </button>
      </div>

      {showVoid && (
        <form
          action={(fd) => {
            fd.set("invoiceId", invoice.id);
            run(voidInvoice, fd);
          }}
          className="mt-5 max-w-lg rounded border border-line-2 bg-ink/40 p-5"
        >
          <p className="label mb-3 text-rust">Void this bill</p>
          <p className="mb-4 text-[13px] leading-relaxed text-ash">
            The bill stays on the record as void — it is never deleted. The customer
            will need a new bill if the work still goes ahead.
          </p>
          <textarea
            name="reason"
            rows={2}
            required
            placeholder="Why is this bill being voided?"
            className="w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo placeholder:text-slate/60"
          />
          <button
            type="submit"
            disabled={pending}
            className="mt-4 rounded-full border border-rust/50 bg-rust/10 px-5 py-2 text-[13px] text-rust transition-colors hover:bg-rust/20 disabled:opacity-60"
          >
            {pending ? "Voiding…" : "Void this bill"}
          </button>
        </form>
      )}

      {error && <p className="mt-4 text-[13px] text-rust">{error}</p>}
    </div>
  );
}
