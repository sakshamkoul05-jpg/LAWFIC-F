"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createCustomer, updateCustomer } from "../actions";
import type { Customer } from "@/lib/invoices";

/** Create a customer, or edit one. One form for both. */
export default function CustomerForm({ customer }: { customer?: Customer | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  function submit(fd: FormData) {
    setError("");
    start(async () => {
      const res = customer ? await updateCustomer(fd) : await createCustomer(fd);
      if (res?.error) setError(res.error);
      else if (res?.id) router.push(`/admin/invoices/customers/${res.id}`);
      else if (customer) router.push(`/admin/invoices/customers/${customer.id}`);
    });
  }

  return (
    <form action={submit} className="max-w-2xl">
      {customer && <input type="hidden" name="customerId" value={customer.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="fullName"
          label="Full name"
          required
          defaultValue={customer?.full_name ?? ""}
          placeholder="Asha Sharma"
        />
        <Field
          name="phone"
          label="Phone"
          defaultValue={customer?.phone ?? ""}
          placeholder="98765 43210"
        />
        <Field
          name="email"
          label="Email"
          defaultValue={customer?.email ?? ""}
          placeholder="asha@example.com"
        />
        <Field
          name="gstin"
          label="GSTIN (optional)"
          defaultValue={customer?.gstin ?? ""}
          placeholder="15 characters"
        />
      </div>

      <label className="label mt-4 block text-slate">
        Address
        <textarea
          name="address"
          rows={2}
          defaultValue={customer?.address ?? ""}
          className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo"
        />
      </label>

      <p className="mt-4 text-[12.5px] leading-relaxed text-slate">
        Editing a customer does not rewrite bills already issued — those carry a
        frozen copy of these details. New bills pick up the new details.
      </p>

      {error && <p className="mt-4 text-[13px] text-rust">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 rounded-full bg-brass px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-brass-hi disabled:opacity-60"
      >
        {pending ? "Saving…" : customer ? "Save changes" : "Create customer"}
      </button>
    </form>
  );
}

function Field({
  name,
  label,
  required,
  defaultValue,
  placeholder,
}: {
  name: string;
  label: string;
  required?: boolean;
  defaultValue: string;
  placeholder?: string;
}) {
  return (
    <label className="label block text-slate">
      {label}
      <input
        name={name}
        required={required}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="mt-2 w-full rounded border border-line-2 bg-ink/60 px-3 py-2.5 text-[13.5px] text-bone outline-none focus:border-brass-lo placeholder:text-slate/60"
      />
    </label>
  );
}
