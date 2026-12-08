-- Telefonische Termine trägt das Team selbst ein, damit online nichts doppelt vergeben wird
create policy "staff legt buchungen an" on public.bookings
  for insert to authenticated with check ((select public.is_staff()));

-- Tägliche Datenbereinigung (DSGVO)
create extension if not exists pg_cron;
select cron.schedule('liwa-purge', '0 3 * * *', 'select public.purge_old_bookings()');
