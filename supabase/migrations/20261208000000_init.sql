-- LIWA Online-Termin: Grundschema
-- Region: eu-central-1 (Frankfurt). Zugriff von außen nur über den Server (Service Role),
-- Mitarbeiter lesen/ändern über RLS, anonyme Nutzer haben keinen direkten Zugriff.

create extension if not exists btree_gist;

-- Mitarbeiter mit Zugang zur Verwaltung (/admin)
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()));
$$;

-- Buchungen
create type public.booking_status as enum ('pending', 'confirmed', 'cancelled');

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  service_id text not null,
  service_name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- Platz/Stuhl 1..n: verhindert Doppelbuchungen auf Datenbankebene
  seat smallint not null check (seat between 1 and 10),
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  customer_phone text not null check (char_length(customer_phone) between 6 and 30),
  customer_email text check (customer_email is null or char_length(customer_email) <= 120),
  note text check (note is null or char_length(note) <= 500),
  status public.booking_status not null default 'confirmed',
  -- Geheimer Link für die Stornierung durch den Kunden
  cancel_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  constraint bookings_no_overlap exclude using gist (
    seat with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status <> 'cancelled')
);

create index bookings_starts_at_idx on public.bookings (starts_at) where status <> 'cancelled';
create index bookings_phone_idx on public.bookings (customer_phone, starts_at);

-- Schließzeiten (Urlaub, Feiertage, Fortbildung): blockieren alle Plätze
create table public.closures (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index closures_range_idx on public.closures using gist (tstzrange(starts_at, ends_at, '[)'));

-- Row Level Security
alter table public.staff enable row level security;
alter table public.bookings enable row level security;
alter table public.closures enable row level security;

create policy "staff sieht sich selbst" on public.staff
  for select to authenticated using (user_id = (select auth.uid()));

create policy "staff liest buchungen" on public.bookings
  for select to authenticated using ((select public.is_staff()));
create policy "staff ändert buchungen" on public.bookings
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

create policy "staff liest schliesszeiten" on public.closures
  for select to authenticated using ((select public.is_staff()));
create policy "staff legt schliesszeiten an" on public.closures
  for insert to authenticated with check ((select public.is_staff()));
create policy "staff löscht schliesszeiten" on public.closures
  for delete to authenticated using ((select public.is_staff()));

-- Datensparsamkeit (DSGVO): Kundendaten 6 Monate nach dem Termin entfernen.
-- Aufruf täglich per pg_cron:  select cron.schedule('purge-bookings', '0 3 * * *', 'select public.purge_old_bookings()');
create or replace function public.purge_old_bookings()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.bookings where ends_at < now() - interval '6 months';
$$;
revoke execute on function public.purge_old_bookings() from public, anon, authenticated;
