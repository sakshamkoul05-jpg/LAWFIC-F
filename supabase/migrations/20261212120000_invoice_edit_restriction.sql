-- Invoices: staff may CREATE, only admin and owner may CHANGE or DELETE.
--
-- Until now every back-office seat from staff up could edit and delete any
-- bill, folder and saved service. The rule the business asked for is finer:
-- staff generate invoices all day, but a bill that has been issued is an
-- admin's call to alter or remove — and the same goes for the folder bar and
-- the services list, which are shared structure rather than one person's work.
-- Guests were already excluded from these tables by staff_can('operate').
--
-- Two changes, in the order they have to happen:
--   1. a new rung on the capability ladder, so "may I change an invoice" has
--      one answer in one place (staff_can), the same as every other question;
--   2. the policies split per verb — SELECT and INSERT stay at 'operate',
--      UPDATE and DELETE move up to 'invoices'. A single `for all` policy
--      cannot say "yes to inserting, no to updating", which is why the old
--      one has to go.

-- ── 1. The ladder ────────────────────────────────────────────────────────
create or replace function public.staff_can(capability text)
returns boolean language sql stable security definer set search_path = public as $$
  select case capability
    when 'view'       then public.staff_rank() >= 10  -- guest and up
    when 'operate'    then public.staff_rank() >= 20  -- staff and up
    when 'invoices'   then public.staff_rank() >= 30  -- admin and up: change or delete bills
    when 'settings'   then public.staff_rank() >= 30  -- admin and up
    when 'people'     then public.staff_rank() >= 40  -- owner only
    else false
  end;
$$;

-- ── 2. The invoices ──────────────────────────────────────────────────────
-- Client names, phone numbers and amounts: staff who can operate the back
-- office only, as before. Writing them is what changed.
alter table public.studio_invoices enable row level security;

drop policy if exists studio_invoices_staff_all on public.studio_invoices;
drop policy if exists studio_invoices_read on public.studio_invoices;
drop policy if exists studio_invoices_insert on public.studio_invoices;
drop policy if exists studio_invoices_update on public.studio_invoices;
drop policy if exists studio_invoices_delete on public.studio_invoices;

create policy studio_invoices_read on public.studio_invoices
  for select using (public.staff_can('operate'));

create policy studio_invoices_insert on public.studio_invoices
  for insert with check (public.staff_can('operate'));

create policy studio_invoices_update on public.studio_invoices
  for update using (public.staff_can('invoices')) with check (public.staff_can('invoices'));

create policy studio_invoices_delete on public.studio_invoices
  for delete using (public.staff_can('invoices'));

-- ── 3. The folders ───────────────────────────────────────────────────────
-- Staff read them (the folder bar has to list them) and a bill may still be
-- created into a folder; creating, renaming and deleting folders is admin's.
alter table public.studio_invoice_folders enable row level security;

drop policy if exists studio_invoice_folders_staff_all on public.studio_invoice_folders;
drop policy if exists studio_invoice_folders_read on public.studio_invoice_folders;
drop policy if exists studio_invoice_folders_insert on public.studio_invoice_folders;
drop policy if exists studio_invoice_folders_update on public.studio_invoice_folders;
drop policy if exists studio_invoice_folders_delete on public.studio_invoice_folders;

create policy studio_invoice_folders_read on public.studio_invoice_folders
  for select using (public.staff_can('operate'));

create policy studio_invoice_folders_insert on public.studio_invoice_folders
  for insert with check (public.staff_can('invoices'));

create policy studio_invoice_folders_update on public.studio_invoice_folders
  for update using (public.staff_can('invoices')) with check (public.staff_can('invoices'));

create policy studio_invoice_folders_delete on public.studio_invoice_folders
  for delete using (public.staff_can('invoices'));

-- ── 4. The services list ─────────────────────────────────────────────────
-- Staff still see it — "Add to bill" reads it — but only admin and owner
-- add, edit or remove entries.
alter table public.studio_services enable row level security;

drop policy if exists studio_services_staff_all on public.studio_services;
drop policy if exists studio_services_read on public.studio_services;
drop policy if exists studio_services_insert on public.studio_services;
drop policy if exists studio_services_update on public.studio_services;
drop policy if exists studio_services_delete on public.studio_services;

create policy studio_services_read on public.studio_services
  for select using (public.staff_can('operate'));

create policy studio_services_insert on public.studio_services
  for insert with check (public.staff_can('invoices'));

create policy studio_services_update on public.studio_services
  for update using (public.staff_can('invoices')) with check (public.staff_can('invoices'));

create policy studio_services_delete on public.studio_services
  for delete using (public.staff_can('invoices'));
