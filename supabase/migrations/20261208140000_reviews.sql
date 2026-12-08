-- Bewertungen über die Website: erscheinen erst nach Freigabe durch den Salon
create type public.review_status as enum ('pending', 'approved', 'rejected');

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  email text not null check (char_length(email) between 5 and 120),
  rating smallint not null check (rating between 1 and 5),
  text text not null check (char_length(text) between 10 and 1000),
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now()
);
create index reviews_approved_idx on public.reviews (created_at desc) where status = 'approved';
create index reviews_email_idx on public.reviews (email, created_at);

alter table public.reviews enable row level security;
create policy "staff liest bewertungen" on public.reviews
  for select to authenticated using ((select public.is_staff()));
create policy "staff ändert bewertungen" on public.reviews
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "staff löscht bewertungen" on public.reviews
  for delete to authenticated using ((select public.is_staff()));
