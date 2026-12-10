-- ════════════════════════════════════════════════════════════════════════
--  Invoice folders and the services catalogue.
--
--  Folders group the studio's bills by the customer or by the brand the
--  work was for, so a client's whole history sits in one place. They live
--  in the database like everything else here — closing the tab does not
--  lose them, and renaming a folder moves every bill inside it at once.
--
--  studio_services is the list of services LAWFIC offers and prices, kept
--  beside the invoices so "Add service" in the editor can put one on a bill
--  without retyping its name and rate every time.
--
--  Safe to run more than once.
-- ════════════════════════════════════════════════════════════════════════

create table if not exists public.studio_invoice_folders (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  -- 'customer' = a client's name, 'brand' = the brand the work was under.
  kind        text not null default 'customer' check (kind in ('customer', 'brand')),
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- One folder per name per kind, whatever the capitalisation: "MV Homes"
-- and "mv homes" are the same folder, or the bar fills with near-duplicates.
create unique index if not exists studio_invoice_folders_name_kind_idx
  on public.studio_invoice_folders (kind, lower(name));

alter table public.studio_invoices
  add column if not exists folder_id uuid references public.studio_invoice_folders(id) on delete set null;

create index if not exists studio_invoices_folder_idx on public.studio_invoices (folder_id);

create table if not exists public.studio_services (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  -- The rate the editor fills in when the service is added to a bill, in
  -- paise so the money never needs rounding on the way in.
  rate_paise  bigint not null default 0 check (rate_paise >= 0),
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index if not exists studio_services_name_idx
  on public.studio_services (lower(name));

-- Same helper the other tables use; repeated so this file runs on its own.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists studio_invoice_folders_touch on public.studio_invoice_folders;
create trigger studio_invoice_folders_touch before update on public.studio_invoice_folders
  for each row execute function public.touch_updated_at();

drop trigger if exists studio_services_touch on public.studio_services;
create trigger studio_services_touch before update on public.studio_services
  for each row execute function public.touch_updated_at();

-- Same line as studio_invoices: client names and prices are for staff who
-- can operate the back office, not for guests.
alter table public.studio_invoice_folders enable row level security;
alter table public.studio_services enable row level security;

drop policy if exists studio_invoice_folders_staff_all on public.studio_invoice_folders;
create policy studio_invoice_folders_staff_all on public.studio_invoice_folders
  for all using (public.staff_can('operate')) with check (public.staff_can('operate'));

drop policy if exists studio_services_staff_all on public.studio_services;
create policy studio_services_staff_all on public.studio_services
  for all using (public.staff_can('operate')) with check (public.staff_can('operate'));
