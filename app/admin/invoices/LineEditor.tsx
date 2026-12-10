"use client";

import { useRef, useState } from "react";
import { formatPaise } from "@/lib/money";
import {
  INVOICE_LINE_KINDS,
  invoiceTotals,
  type InvoiceLineKind,
} from "@/lib/invoices";

export type EditorLine = {
  key: number;
  kind: InvoiceLineKind;
  description: string;
  amountRupees: number;
};

/**
 * The bill lines. Staff add, edit and remove rows; the running totals
 * update as they type. The lines travel with the form as one hidden JSON
 * field, in paise, so the server action receives exactly what was shown.
 *
 * GST is charged on professional-kind lines only — the preview says so
 * next to the number, so nobody is surprised by it.
 */
export default function LineEditor({
  initial,
  gstRateBps,
}: {
  initial: { kind: InvoiceLineKind; description: string; amountRupees: number }[];
  gstRateBps: number | null;
}) {
  const nextKey = useRef(initial.length);
  const [lines, setLines] = useState<EditorLine[]>(
    initial.length > 0
      ? initial.map((l, i) => ({ ...l, key: i }))
      : [{ key: 0, kind: "professional", description: "", amountRupees: 0 }]
  );

  function update(key: number, patch: Partial<EditorLine>) {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function remove(key: number) {
    setLines((ls) => (ls.length <= 1 ? ls : ls.filter((l) => l.key !== key)));
  }

  function add() {
    nextKey.current += 1;
    setLines((ls) => [
      ...ls,
      { key: nextKey.current, kind: "other", description: "", amountRupees: 0 },
    ]);
  }

  const totals = invoiceTotals(
    lines.map((l) => ({ kind: l.kind, amount_paise: l.amountRupees * 100 })),
    gstRateBps
  );

  return (
    <div>
      <input
        type="hidden"
        name="linesJson"
        value={JSON.stringify(
          lines.map((l) => ({
            kind: l.kind,
            description: l.description,
            amount_paise: l.amountRupees * 100,
          }))
        )}
      />

      <div className="flex flex-col gap-3">
        {lines.map((l) => (
          <div key={l.key} className="grid gap-2 rounded border border-line-2 bg-ink/60 p-3 sm:grid-cols-[150px_1fr_130px_32px] sm:items-center">
            <select
              value={l.kind}
              onChange={(e) => update(l.key, { kind: e.target.value as InvoiceLineKind })}
              className="w-full rounded border border-line-2 bg-ink px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo"
              aria-label="Line kind"
            >
              {INVOICE_LINE_KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
            <input
              value={l.description}
              onChange={(e) => update(l.key, { description: e.target.value })}
              placeholder="What this line is for — e.g. PAN application"
              className="w-full rounded border border-line-2 bg-ink px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo placeholder:text-slate/60"
              aria-label="Line description"
            />
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[13px] text-slate">
                ₹
              </span>
              <input
                type="number"
                min={0}
                step={1}
                value={l.amountRupees}
                onChange={(e) =>
                  update(l.key, { amountRupees: Math.max(0, Math.floor(Number(e.target.value) || 0)) })
                }
                className="w-full rounded border border-line-2 bg-ink py-2.5 pl-8 pr-3 font-mono text-[14px] text-bone outline-none focus:border-brass-lo tnum"
                aria-label="Line amount in rupees"
              />
            </div>
            <button
              type="button"
              onClick={() => remove(l.key)}
              disabled={lines.length <= 1}
              className="rounded-full border border-line-2 px-2 py-1 text-[13px] text-ash transition-colors hover:border-rust/50 hover:text-rust disabled:opacity-40"
              aria-label="Remove line"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={add}
        className="mt-3 rounded-full border border-line-2 px-4 py-1.5 text-[13px] text-ash transition-colors hover:border-line-3 hover:text-bone"
      >
        + Add a line
      </button>

      <dl className="mt-5 max-w-xs space-y-1.5 text-[13.5px]">
        <div className="flex justify-between gap-4">
          <dt className="text-ash">Subtotal</dt>
          <dd className="font-mono text-bone tnum">{formatPaise(totals.subtotalPaise)}</dd>
        </div>
        {gstRateBps !== null && (
          <div className="flex justify-between gap-4">
            <dt className="text-ash">
              GST @ {(gstRateBps / 100).toString()}%
              <span className="ml-2 text-[11.5px] text-slate">professional fee only</span>
            </dt>
            <dd className="font-mono text-bone tnum">{formatPaise(totals.gstPaise)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 border-t border-line-2 pt-2">
          <dt className="text-bone">Total</dt>
          <dd className="font-mono text-[15px] text-brass tnum">
            {formatPaise(totals.totalPaise)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
