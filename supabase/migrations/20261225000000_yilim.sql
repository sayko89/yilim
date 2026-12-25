-- Yılım: tablolar, erişim kuralları (RLS) ve fotoğraf deposu

-- Kullanıcının bütün kayıtları (görev, hedef, başvuru, pano parçası...).
-- Her satırın sahibi vardır; id kullanıcı içinde tekildir.
create table public.items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 32768),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.items enable row level security;
create policy "kendi kayitlarini gorur" on public.items for select to authenticated using (user_id = (select auth.uid()));
create policy "kendine kayit ekler" on public.items for insert to authenticated with check (user_id = (select auth.uid()));
create policy "kendi kaydini degistirir" on public.items for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "kendi kaydini siler" on public.items for delete to authenticated using (user_id = (select auth.uid()));

create function public.items_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' and (select count(*) from public.items where user_id = new.user_id) >= 5000 then
    raise exception 'item_limit';
  end if;
  return new;
end $$;
create trigger items_guard before insert or update on public.items for each row execute function public.items_guard();

-- Aydınlatma metnini okuduğu an. Kullanıcı okur; yazma yalnızca fonksiyonla olur, saat sunucudan gelir.
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  terms_version text not null,
  terms_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "kendi onayini gorur" on public.profiles for select to authenticated using (user_id = (select auth.uid()));

create function public.accept_terms(version text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'no_user'; end if;
  insert into public.profiles (user_id, terms_version) values (auth.uid(), left(version, 20))
  on conflict (user_id) do update set terms_version = excluded.terms_version, terms_at = now();
end $$;

-- Fotoğraflar: kapalı depo. Yol "<kullanıcı id>/<dosya>" biçimindedir.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pano', 'pano', false, 1048576, array['image/jpeg']);
create function public.photo_room() returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < 40 from storage.objects where bucket_id = 'pano' and (storage.foldername(name))[1] = auth.uid()::text;
$$;
create policy "pano okur" on storage.objects for select to authenticated
  using (bucket_id = 'pano' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "pano ekler" on storage.objects for insert to authenticated
  with check (bucket_id = 'pano' and (storage.foldername(name))[1] = (select auth.uid()::text) and (select public.photo_room()));
create policy "pano siler" on storage.objects for delete to authenticated
  using (bucket_id = 'pano' and (storage.foldername(name))[1] = (select auth.uid()::text));

-- Yetkiler: varsayılanları kapat, gerekeni aç.
revoke all on public.items, public.profiles from anon, authenticated;
grant select, insert, update, delete on public.items to authenticated;
grant select on public.profiles to authenticated;
revoke execute on function public.items_guard(), public.accept_terms(text), public.photo_room() from public, anon, authenticated;
grant execute on function public.accept_terms(text), public.photo_room() to authenticated;
