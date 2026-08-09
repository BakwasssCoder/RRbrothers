-- Storage buckets + policies for the RR BROTHERS media library.
insert into storage.buckets (id, name, public) values
  ('products','products',true), ('banners','banners',true), ('collections','collections',true),
  ('brand','brand',true), ('reviews','reviews',true), ('campaigns','campaigns',true)
on conflict (id) do nothing;

do $$ declare b text;
begin
  foreach b in array array['products','banners','collections','brand','campaigns'] loop
    execute format($f$ drop policy if exists "public read %1$s" on storage.objects; $f$, b);
  end loop;
end $$;

drop policy if exists "rr public read" on storage.objects;
create policy "rr public read" on storage.objects for select
  using (bucket_id in ('products','banners','collections','brand','reviews','campaigns'));

drop policy if exists "rr admin write" on storage.objects;
create policy "rr admin write" on storage.objects for all
  using (bucket_id in ('products','banners','collections','brand','campaigns') and public.is_admin())
  with check (bucket_id in ('products','banners','collections','brand','campaigns') and public.is_admin());

drop policy if exists "rr review upload" on storage.objects;
create policy "rr review upload" on storage.objects for insert
  with check (bucket_id = 'reviews' and auth.uid() is not null);
