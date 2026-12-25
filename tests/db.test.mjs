import { test } from 'node:test';import assert from 'node:assert/strict';import { readFileSync } from 'node:fs';import { PGlite } from '@electric-sql/pglite';
const db=new PGlite(),A='00000000-0000-0000-0000-00000000000a',B='00000000-0000-0000-0000-00000000000b';
// Supabase'in hazır verdiği parçaların küçük kopyası
await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create schema storage;
create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id serial primary key,bucket_id text,name text);alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1]$$;
grant usage on schema auth,storage,public to anon,authenticated,service_role;grant all on storage.objects to anon,authenticated;grant all on all sequences in schema storage to anon,authenticated;
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;alter default privileges in schema public grant all on functions to anon,authenticated,service_role;
insert into auth.users values('${A}'),('${B}');`);
await db.exec(readFileSync(new URL('../supabase/migrations/20261225000000_yilim.sql',import.meta.url),'utf8'));
async function as(role,uid,sql){await db.exec(`reset role;select set_config('test.uid','${uid||''}',false);set role ${role}`);try{return (await db.query(sql)).rows}finally{await db.exec('reset role')}}
const no=(role,uid,sql,m)=>assert.rejects(as(role,uid,sql),m);
test('herkes yalnızca kendi kaydını görür ve değiştirir',async()=>{
  await as('authenticated',A,`insert into items(id,data) values('t1','{"text":"gizli"}')`);
  assert.equal((await as('authenticated',A,'select * from items')).length,1);
  assert.equal((await as('authenticated',B,'select * from items')).length,0);
  assert.equal((await as('authenticated',B,`update items set data='{}' returning id`)).length,0);
  assert.equal((await as('authenticated',B,`delete from items returning id`)).length,0);
  await no('authenticated',B,`insert into items(user_id,id,data) values('${A}','x','{}')`,/row-level security/);
  await as('authenticated',B,`insert into items(id,data) values('t1','{}')`);
  await no('authenticated',B,`update items set user_id='${A}',id='y'`,/row-level security/);
});
test('giriş yapmayan hiçbir şeye erişemez',async()=>{for(const t of['items','profiles'])await no('anon','',`select * from ${t}`,/permission denied/);await no('anon','',`select accept_terms('1')`,/permission denied/)});
test('çok büyük ya da bozuk kayıt reddedilir',async()=>{await no('authenticated',A,`insert into items(id,data) values('b',jsonb_build_object('a',repeat('x',40000)))`,/check/);await no('authenticated',A,`insert into items(id,data) values('a/b','{}')`,/check/)});
test('aydınlatma kaydı elle yazılamaz',async()=>{
  await no('authenticated',A,`insert into profiles(user_id,terms_version) values('${A}','1')`,/permission denied/);await as('authenticated',A,`select accept_terms('1')`);
  assert.equal((await as('authenticated',A,'select * from profiles'))[0].terms_version,'1');assert.equal((await as('authenticated',B,'select * from profiles')).length,0);
});
test('fotoğraflar kişiye özel ve sınırlı',async()=>{
  await as('authenticated',A,`insert into storage.objects(bucket_id,name) values('pano','${A}/1.jpg')`);
  assert.equal((await as('authenticated',B,'select * from storage.objects')).length,0);await no('authenticated',B,`insert into storage.objects(bucket_id,name) values('pano','${A}/2.jpg')`,/row-level security/);
  await db.exec(`insert into storage.objects(bucket_id,name) select 'pano','${A}/x'||g from generate_series(1,39) g`);await no('authenticated',A,`insert into storage.objects(bucket_id,name) values('pano','${A}/y.jpg')`,/row-level security/);
});
test('hesap silinince kayıtlar da gider',async()=>{await db.exec(`delete from auth.users where id='${A}'`);for(const t of['items','profiles'])assert.equal((await db.query(`select 1 from ${t} where user_id='${A}'`)).rows.length,0)});
