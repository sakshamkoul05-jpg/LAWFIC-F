"use client";

import { useState, useTransition } from "react";
import { updateInvoice } from "../actions";
import LineEditor from "../LineEditor";
import type { Invoice, InvoiceLine } from "@/lib/invoices";

/** Edit a draft bill. Issued, paid and void bills are locked by design. */
export default function InvoiceEditForm({
  invoice,
  lines,
}: {
  invoice: Invoice;
  lines: InvoiceLine[];
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [gstPercent, setGstPercent] = useState(
    invoice.gst_rate_bps === null ? "" : String(invoice.gst_rate_bps / 100)
  );

  const gstBps = (() => {
    const n = Number(gstPercent);
    return gstPercent.trim() === "" || !Number.isFinite(n) ? null : Math.round(n * 100);
  })();

  function submit(fd: FormData) {
    setError("");
    start(async () => {
      const res = await updateInvoice(fd);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <form action={submit} className="max-w-3xl">
      <input type="hidden" name="invoiceId" value={invoice.id} />

      <p className="label mb-4 text-brass">Bill lines</p>
      <LineEditor
        initial={lines.map((l) => ({
          kind: l.kind,
          description: l.description,
          amountRupees: Math.round(l.amount_paise / 100),
        }))}
        gstRateBps={gstBps}
      />

      <p className="label mb-4 mt-10 text-brass">Billed to</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="billingName"
          label="Name"
          defaultValue={invoice.billing_name}
          required
        />
        <Field name="billingPhone" label="Phone" defaultValue={invoice.billing_phone ?? ""} />
        <Field name="billingEmail" label="Email" defaultValue={invoice.billing_email ?? ""} />
        <Field
          name="billingGstin"
          label="GSTIN"
          defaultValue={invoice.billing_gstin ?? ""}
        />
      </div>
      <label className="label mt-4 block text-slate">
        Address
        <textarea
          name="billingAddress"
          rows={2}
          defaultValue={invoice.billing_address ?? ""}
          className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo"
        />
      </label>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <label className="label block text-slate">
          GST % (optional)
          <input
            name="gstPercent"
            type="number"
            min={0}
            max={100}
            step="0.1"
            value={gstPercent}
            onChange={(e) => setGstPercent(e.target.value)}
            placeholder="Leave blank for no GST"
            className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 font-mono text-[14px] text-bone outline-none focus:border-brass-lo placeholder:text-slate/60 tnum"
          />
          <span className="mt-1.5 block text-[11.5px] normal-case tracking-normal text-slate">
            Charged on the professional fee only.
          </span>
        </label>
        <label className="label block text-slate">
          Due date (optional)
          <input
            name="dueDate"
            type="date"
            defaultValue={invoice.due_date ?? ""}
            className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 font-mono text-[14px] text-bone outline-none focus:border-brass-lo tnum"
          />
        </label>
      </div>

      <label className="label mt-5 block text-slate">
        Note on the bill (optional)
        <textarea
          name="notes"
          rows={2}
          defaultValue={invoice.notes ?? ""}
          className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo"
        />
      </label>

      {error && <p className="mt-4 text-[13px] text-rust">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 rounded-full bg-brass px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-brass-hi disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

function Field({
  name,
  label,
  defaultValue,
  required,
}: {
  name: string;
  label: string;
  defaultValue: string;
  required?: boolean;
}) {
  return (
    <label className="label block text-slate">
      {label}
      <input
        name={name}
        defaultValue={defaultValue}
        required={required}
        className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo"
      />
    </label>
  );
}
