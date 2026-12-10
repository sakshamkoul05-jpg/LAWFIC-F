"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-full bg-brass px-5 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-brass-hi"
    >
      Print
    </button>
  );
}
