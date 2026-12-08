-- LIWA: Erinnerungen, Umbuchen, Warteliste, Inhalte (Aktuelles, Leistungen, Hinweis)

-- Buchungen: Erinnerung (Vortag) und Umbuchung nachvollziehen
alter table public.bookings
  add column reminder_sent_at timestamptz,
  add column rescheduled_at timestamptz;

create index bookings_reminder_idx on public.bookings (starts_at)
  where status <> 'cancelled' and reminder_sent_at is null and customer_email is not null;

-- Warteliste: "Benachrichtigen, wenn an diesem Tag etwas frei wird"
create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  service_id text not null,
  date date not null,
  name text check (name is null or char_length(name) between 2 and 80),
  email text not null check (char_length(email) between 5 and 120),
  token uuid not null unique default gen_random_uuid(),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (email, date, service_id)
);
create index waitlist_open_idx on public.waitlist (date) where notified_at is null;

-- Aktuelles / Neuigkeiten
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title text not null check (char_length(title) between 2 and 140),
  excerpt text check (excerpt is null or char_length(excerpt) <= 300),
  body text not null default '' check (char_length(body) <= 20000),
  cover text check (cover is null or char_length(cover) <= 300),
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_published_idx on public.posts (published_at desc) where published;

-- Leistungen: Preise/Dauer aus der Verwaltung überschreiben die Standardwerte im Code
create table public.service_overrides (
  service_id text primary key check (char_length(service_id) <= 40),
  price_from integer check (price_from is null or price_from between 0 and 10000),
  duration_min integer check (duration_min is null or duration_min between 10 and 600),
  bookable boolean,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Einstellungen (genau eine Zeile): Hinweisbanner
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  announcement text check (announcement is null or char_length(announcement) <= 200),
  announcement_active boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1);

-- RLS
alter table public.waitlist enable row level security;
alter table public.posts enable row level security;
alter table public.service_overrides enable row level security;
alter table public.site_settings enable row level security;

create policy "staff liest warteliste" on public.waitlist
  for select to authenticated using ((select public.is_staff()));
create policy "staff löscht warteliste" on public.waitlist
  for delete to authenticated using ((select public.is_staff()));

create policy "öffentlich: veröffentlichte beiträge" on public.posts
  for select to anon, authenticated using (published or (select public.is_staff()));
create policy "staff legt beiträge an" on public.posts
  for insert to authenticated with check ((select public.is_staff()));
create policy "staff ändert beiträge" on public.posts
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "staff löscht beiträge" on public.posts
  for delete to authenticated using ((select public.is_staff()));

create policy "öffentlich: leistungen" on public.service_overrides
  for select to anon, authenticated using (true);
create policy "staff legt leistungen an" on public.service_overrides
  for insert to authenticated with check ((select public.is_staff()));
create policy "staff ändert leistungen" on public.service_overrides
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

create policy "öffentlich: einstellungen" on public.site_settings
  for select to anon, authenticated using (true);
create policy "staff ändert einstellungen" on public.site_settings
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

-- Datensparsamkeit: Warteliste nach dem Wunschtag entfernen
create or replace function public.purge_old_bookings()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.bookings where ends_at < now() - interval '6 months';
  delete from public.waitlist where date < (now() at time zone 'Europe/Berlin')::date - 1;
$$;
revoke execute on function public.purge_old_bookings() from public, anon, authenticated;
