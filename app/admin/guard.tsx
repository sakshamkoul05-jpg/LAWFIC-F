import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

/**
 * The back-office gate, shared by /admin and /admin/invoices.
 *
 * The check here is a courtesy so the UI can show a sensible message; the
 * check that matters is the one inside each database function, which holds
 * even if this file is bypassed entirely.
 */
export async function getStaffClient() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data: staff } = await supabase.rpc("is_staff");
  if (!staff) return null;
  return supabase;
}

export function Locked({
  title,
  body,
  signIn,
}: {
  title: string;
  body: string;
  signIn?: boolean;
}) {
  return (
    <section className="grain relative min-h-[70vh] overflow-hidden">
      <div className="relative z-2 mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <p className="label text-brass">Back office</p>
        <h1 className="mt-6 font-display text-[clamp(28px,4vw,40px)] leading-[1.1] text-bone">
          {title}
        </h1>
        <p className="mt-6 max-w-lg text-[16px] leading-relaxed text-ash">{body}</p>
        {signIn && (
          <Link
            href="/login?next=/admin"
            className="mt-8 inline-block rounded-full bg-brass px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-brass-hi"
          >
            Sign in
          </Link>
        )}
      </div>
    </section>
  );
}
