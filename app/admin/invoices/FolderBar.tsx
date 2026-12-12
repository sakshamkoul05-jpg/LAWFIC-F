"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { deleteFolder, saveFolder, type FolderKind } from "./actions";

/**
 * The folder bar above the invoice table: every folder with its count, a way
 * to make one, and — once a folder is open — to rename or delete it.
 *
 * Folders are rows in the database, not state in this component, so what the
 * bar shows is what survives a reload. Creating or renaming goes through the
 * server actions and revalidates the page, so the counts under it are never
 * a guess.
 */

type Folder = { id: string; name: string; kind: FolderKind };

const chip =
  "rounded-full border px-3 py-1.5 text-[12.5px] transition-colors whitespace-nowrap";
const active = "border-primary bg-primary-light text-primary";
const idle = "border-border text-muted-foreground hover:border-border-3 hover:text-foreground";
const small = "rounded-lg border border-border px-3 py-1.5 text-[12.5px] text-foreground transition-colors hover:border-border-3 disabled:opacity-50";
const input =
  "rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] text-foreground outline-none transition-colors placeholder:text-subtle focus:border-primary/60";

export default function FolderBar({
  folders,
  counts,
  total,
  current,
  query,
  missing,
  canManage = true,
}: {
  folders: Folder[];
  counts: Record<string, number>;
  total: number;
  /** The folder the table is showing, or null for all invoices. */
  current: string | null;
  /** The search term, so links keep it. */
  query: string;
  /** The folders table has not been created yet (migration not run). */
  missing: boolean;
  /** Staff may browse folders but not make, rename or delete one. */
  canManage?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<FolderKind>("customer");

  const here = folders.find((f) => f.id === current) ?? null;
  const href = (id: string | null) => {
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (id) p.set("folder", id);
    const s = p.toString();
    return s ? `/admin/invoices?${s}` : "/admin/invoices";
  };

  const run = (work: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => {
    setMsg(null);
    start(async () => {
      const r = await work();
      if (!r.ok) setMsg({ tone: "err", text: r.error ?? "That did not work." });
      else {
        setMsg(null);
        after?.();
        router.refresh();
      }
    });
  };

  const create = (e: FormEvent) => {
    e.preventDefault();
    run(
      () => saveFolder(null, name, kind),
      () => {
        setName("");
        setCreating(false);
      },
    );
  };

  const rename = (e: FormEvent) => {
    e.preventDefault();
    if (!here) return;
    run(
      () => saveFolder(here.id, name || here.name, kind),
      () => setRenaming(false),
    );
  };

  if (missing) {
    return (
      <p className="mt-5 rounded-xl border border-border bg-surface-2 px-4 py-3 text-[12.5px] leading-relaxed text-muted-foreground">
        Folders need one table that isn’t set up yet. Run{" "}
        <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11.5px]">supabase/migrations/20261210090000_invoice_folders_services.sql</code>{" "}
        in the Supabase SQL editor, then reload. Invoices keep saving without it — they just sit outside folders.
      </p>
    );
  }

  const link = (f: Folder) => (
    <Link
      key={f.id}
      href={href(f.id)}
      className={`${chip} ${current === f.id ? active : idle}`}
      title={f.kind === "customer" ? "Customer folder" : "Brand folder"}
    >
      <span className="opacity-60">{f.kind === "customer" ? "👤" : "🏷"} </span>
      {f.name}
      <span className="ml-1.5 opacity-70">{counts[f.id] ?? 0}</span>
    </Link>
  );

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={href(null)} className={`${chip} ${current === null ? active : idle}`}>
          All invoices <span className="ml-1.5 opacity-70">{total}</span>
        </Link>
        {folders.filter((f) => f.kind === "customer").map(link)}
        {folders.filter((f) => f.kind === "brand").map(link)}
        {canManage && (
          <button type="button" onClick={() => { setCreating((v) => !v); setRenaming(false); setName(""); }} disabled={pending} className={`${small} border-dashed`}>
            + New folder
          </button>
        )}
      </div>

      {msg && (
        <p role="status" className={`mt-2 text-[12.5px] ${msg.tone === "ok" ? "text-success" : "text-destructive"}`}>
          {msg.text}
        </p>
      )}

      {creating && (
        <form onSubmit={create} className="mt-3 flex flex-wrap items-center gap-2">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Folder name — the customer or the brand"
            maxLength={60}
            className={`${input} w-64`}
          />
          <select value={kind} onChange={(e) => setKind(e.target.value as FolderKind)} className={input}>
            <option value="customer">Customer folder</option>
            <option value="brand">Brand folder</option>
          </select>
          <button disabled={pending || !name.trim()} className={small}>
            {pending ? "Creating…" : "Create folder"}
          </button>
          <button type="button" onClick={() => setCreating(false)} className="text-[12.5px] text-muted-foreground hover:text-foreground">
            Cancel
          </button>
        </form>
      )}

      {here && !creating && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[12.5px] text-muted-foreground">
            {here.kind === "customer" ? "Customer" : "Brand"} folder · {counts[here.id] ?? 0} invoice{(counts[here.id] ?? 0) === 1 ? "" : "s"} · opened from the bar
          </span>
          {canManage && (
            <>
              <button
                type="button"
                onClick={() => { setRenaming((v) => !v); setName(here.name); setKind(here.kind); }}
                disabled={pending}
                className="text-[12.5px] text-primary hover:underline"
              >
                {renaming ? "Close" : "Rename"}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (window.confirm(`Delete the folder “${here.name}”? The invoices inside stay, just outside a folder.`))
                    run(() => deleteFolder(here.id), () => router.push(href(null)));
                }}
                className="text-[12.5px] text-destructive hover:underline"
              >
                Delete folder
              </button>
            </>
          )}
          {renaming && (
            <form onSubmit={rename} className="flex flex-wrap items-center gap-2">
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={`${input} w-56`} />
              <select value={kind} onChange={(e) => setKind(e.target.value as FolderKind)} className={input}>
                <option value="customer">Customer</option>
                <option value="brand">Brand</option>
              </select>
              <button disabled={pending || !(name || here.name).trim()} className={small}>
                {pending ? "Saving…" : "Save name"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
