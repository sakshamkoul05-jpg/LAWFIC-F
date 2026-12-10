"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createInvoice } from "../actions";
import LineEditor from "../LineEditor";
import type { InvoiceLineKind } from "@/lib/invoices";

type CustomerOption = { id: string; full_name: string; phone: string | null };

/**
 * Create a bill. Staff pick an existing customer or create one inline —
 * the bill is saved against that customer either way, so it stays findable
 * under their name afterwards.
 */
export default function NewInvoiceForm({
  customers,
  preselectedCustomerId,
  suggestedLines,
  orderId,
}: {
  customers: CustomerOption[];
  preselectedCustomerId: string | null;
  suggestedLines: { kind: InvoiceLineKind; description: string; amountRupees: number }[];
  orderId: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [customerMode, setCustomerMode] = useState<"existing" | "new">(
    preselectedCustomerId ? "existing" : customers.length > 0 ? "existing" : "new"
  );
  const [customerId, setCustomerId] = useState(preselectedCustomerId ?? "");
  const [gstPercent, setGstPercent] = useState("");

  const gstBps = (() => {
    const n = Number(gstPercent);
    return gstPercent.trim() === "" || !Number.isFinite(n) ? null : Math.round(n * 100);
  })();

  function submit(fd: FormData) {
    setError("");
    start(async () => {
      const res = await createInvoice(fd);
      if (res?.error) setError(res.error);
      else if (res?.id) router.push(`/admin/invoices/${res.id}`);
    });
  }

  return (
    <form action={submit} className="max-w-3xl">
      <input type="hidden" name="orderId" value={orderId ?? ""} />

      {/* customer */}
      <p className="label mb-4 text-brass">Customer</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCustomerMode("existing")}
          className={`rounded-full px-4 py-1.5 text-[13px] transition-colors ${
            customerMode === "existing"
              ? "bg-brass text-ink"
              : "border border-line-2 text-ash hover:text-bone"
          }`}
        >
          Existing customer
        </button>
        <button
          type="button"
          onClick={() => setCustomerMode("new")}
          className={`rounded-full px-4 py-1.5 text-[13px] transition-colors ${
            customerMode === "new"
              ? "bg-brass text-ink"
              : "border border-line-2 text-ash hover:text-bone"
          }`}
        >
          New customer
        </button>
      </div>

      {customerMode === "existing" ? (
        <div className="mt-4">
          <label className="label block text-slate">
            Bill to
            <select
              name="customerId"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              required
              className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 text-[14px] text-bone outline-none focus:border-brass-lo"
            >
              <option value="" disabled>
                Choose a customer…
              </option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                  {c.phone ? ` · ${c.phone}` : ""}
                </option>
              ))}
            </select>
          </label>
          {customers.length === 0 && (
            <p className="mt-2 text-[13px] text-slate">
              No customers yet — create one below instead.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 rounded border border-line-2 bg-ink/40 p-5">
          <input type="hidden" name="customerId" value="new" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="fullName" label="Full name" required placeholder="Asha Sharma" />
            <Field name="phone" label="Phone" placeholder="98765 43210" />
            <Field name="email" label="Email" placeholder="asha@example.com" />
            <Field name="gstin" label="GSTIN (optional)" placeholder="15 characters" />
          </div>
          <label className="label mt-4 block text-slate">
            Address
            <textarea
              name="address"
              rows={2}
              className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo"
            />
          </label>
        </div>
      )}

      {/* lines */}
      <p className="label mb-4 mt-10 text-brass">Bill lines</p>
      <LineEditor initial={suggestedLines} gstRateBps={gstBps} />

      {/* gst, due, notes */}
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
            Charged on the professional fee only. No rate is filled in for you — enter
            the rate LAWFIC charges.
          </span>
        </label>
        <label className="label block text-slate">
          Due date (optional)
          <input
            name="dueDate"
            type="date"
            className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 font-mono text-[14px] text-bone outline-none focus:border-brass-lo tnum"
          />
        </label>
      </div>

      <label className="label mt-5 block text-slate">
        Note on the bill (optional)
        <textarea
          name="notes"
          rows={2}
          className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo"
        />
      </label>

      {error && <p className="mt-4 text-[13px] text-rust">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 rounded-full bg-brass px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-brass-hi disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save as draft"}
      </button>
    </form>
  );
}

function Field({
  name,
  label,
  required,
  placeholder,
}: {
  name: string;
  label: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="label block text-slate">
      {label}
      <input
        name={name}
        required={required}
        placeholder={placeholder}
        className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo placeholder:text-slate/60"
      />
    </label>
  );
}
