"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setInvoiceFolder, type FolderKind } from "./actions";

/**
 * The folder cell in each invoice row: pick one and the bill moves at once.
 * Same server action the editor uses, so there is one way a bill changes
 * folder and one place the write is checked.
 */

type Folder = { id: string; name: string; kind: FolderKind };

export default function MoveToFolder({
  invoiceId,
  folderId,
  folders,
  canManage = true,
}: {
  invoiceId: string;
  folderId: string | null;
  folders: Folder[];
  /** Staff may see which folder a bill is in but not move it. */
  canManage?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const customers = folders.filter((f) => f.kind === "customer");
  const brands = folders.filter((f) => f.kind === "brand");

  if (folders.length === 0) {
    return <span className="text-[12.5px] text-subtle">—</span>;
  }

  return (
    <select
      aria-label="Folder"
      value={folderId ?? ""}
      disabled={pending || !canManage}
      title={canManage ? undefined : "Only an admin or owner can move an invoice."}
      onChange={(e) => {
        const next = e.target.value || null;
        start(async () => {
          const r = await setInvoiceFolder(invoiceId, next);
          if (!r.ok) window.alert(r.error ?? "Could not move the invoice.");
          else router.refresh();
        });
      }}
      className="max-w-[160px] rounded-lg border border-border bg-background px-2 py-1 text-[12.5px] text-foreground outline-none transition-colors hover:border-border-3 focus:border-primary/60 disabled:opacity-50"
    >
      <option value="">No folder</option>
      {customers.length > 0 && (
        <optgroup label="Customer folders">
          {customers.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </optgroup>
      )}
      {brands.length > 0 && (
        <optgroup label="Brand folders">
          {brands.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}
