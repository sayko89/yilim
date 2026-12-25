-- Yılım: tablolar, erişim kuralları (RLS), fotoğraf deposu ve tarama sınırı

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

-- Onaylar. Kullanıcı okur; yazma yalnızca aşağıdaki fonksiyonlarla olur, saat sunucudan gelir.
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  terms_version text not null,
  terms_at timestamptz not null default now(),
  ai_consent_at timestamptz
);
alter table public.profiles enable row level security;
create policy "kendi onayini gorur" on public.profiles for select to authenticated using (user_id = (select auth.uid()));

create function public.accept_terms(version text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'no_user'; end if;
  insert into public.profiles (user_id, terms_version) values (auth.uid(), left(version, 20))
  on conflict (user_id) do update set terms_version = excluded.terms_version, terms_at = now();
end $$;

create function public.set_ai_consent(ok boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set ai_consent_at = case when ok then now() end where user_id = auth.uid();
  if not found then raise exception 'no_profile'; end if;
end $$;

-- Tarama sınırı: hem kişi başı hem bütün site için aylık tavan. Maliyeti bu tablo korur.
create table public.scan_limits (
  one boolean primary key default true check (one),
  per_user int not null,
  total int not null
);
insert into public.scan_limits (per_user, total) values (20, 1000);
create table public.scan_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  month date not null,
  used int not null default 0,
  primary key (user_id, month)
);
create table public.scan_totals (month date primary key, used int not null default 0);
alter table public.scan_limits enable row level security;
alter table public.scan_usage enable row level security;
alter table public.scan_totals enable row level security;
create policy "kendi kullanimini gorur" on public.scan_usage for select to authenticated using (user_id = (select auth.uid()));

create function public.use_scan() returns int language plpgsql security definer set search_path = '' as $$
declare lim public.scan_limits; m date := date_trunc('month', now() at time zone 'Europe/Istanbul')::date; n int; t int;
begin
  if auth.uid() is null then raise exception 'no_user'; end if;
  if not exists (select 1 from public.profiles where user_id = auth.uid() and ai_consent_at is not null) then raise exception 'no_consent'; end if;
  select * into lim from public.scan_limits;
  insert into public.scan_usage as u (user_id, month, used) values (auth.uid(), m, 1)
    on conflict (user_id, month) do update set used = u.used + 1 returning used into n;
  if n > lim.per_user then raise exception 'scan_limit'; end if;
  insert into public.scan_totals as s (month, used) values (m, 1)
    on conflict (month) do update set used = s.used + 1 returning used into t;
  if t > lim.total then raise exception 'site_limit'; end if;
  return lim.per_user - n;
end $$;

-- Claude yanıt veremezse hak geri verilir. Yalnızca sunucu çağırabilir.
create function public.refund_scan(uid uuid) returns void language sql security definer set search_path = '' as $$
  update public.scan_usage set used = greatest(used - 1, 0) where user_id = uid and month = date_trunc('month', now() at time zone 'Europe/Istanbul')::date;
  update public.scan_totals set used = greatest(used - 1, 0) where month = date_trunc('month', now() at time zone 'Europe/Istanbul')::date;
$$;

-- Fotoğraflar: kapalı depo. Yol "<kullanıcı id>/<dosya>" biçimindedir.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pano', 'pano', false, 3145728, array['image/jpeg']);
create function public.photo_room() returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < 100 from storage.objects where bucket_id = 'pano' and (storage.foldername(name))[1] = auth.uid()::text;
$$;
create policy "pano okur" on storage.objects for select to authenticated
  using (bucket_id = 'pano' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "pano ekler" on storage.objects for insert to authenticated
  with check (bucket_id = 'pano' and (storage.foldername(name))[1] = (select auth.uid()::text) and (select public.photo_room()));
create policy "pano siler" on storage.objects for delete to authenticated
  using (bucket_id = 'pano' and (storage.foldername(name))[1] = (select auth.uid()::text));

-- Yetkiler: varsayılanları kapat, gerekeni aç.
revoke all on public.items, public.profiles, public.scan_limits, public.scan_usage, public.scan_totals from anon, authenticated;
grant select, insert, update, delete on public.items to authenticated;
grant select on public.profiles, public.scan_usage to authenticated;
revoke execute on function public.items_guard(), public.accept_terms(text), public.set_ai_consent(boolean), public.use_scan(), public.refund_scan(uuid), public.photo_room() from public, anon, authenticated;
grant execute on function public.accept_terms(text), public.set_ai_consent(boolean), public.use_scan(), public.photo_room() to authenticated;
grant execute on function public.refund_scan(uuid) to service_role;
