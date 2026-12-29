-- Apply once to a dedicated Supabase project. Grant staff access separately.
create schema if not exists studio_private;
revoke all on schema studio_private from public, anon, authenticated;
create table studio_private.editors(email text primary key check(email=lower(trim(email))));
alter table studio_private.editors enable row level security;
create function studio_private.fvs_can_edit() returns boolean language sql stable security definer
set search_path='' as $$
 select exists(select 1 from auth.users u join studio_private.editors e
 on e.email=lower(u.email) where u.id=auth.uid() and u.email_confirmed_at is not null
 and u.deleted_at is null and (u.banned_until is null or u.banned_until<now()))
$$;
revoke all on function studio_private.fvs_can_edit() from public,anon;
grant execute on function studio_private.fvs_can_edit() to authenticated;
grant usage on schema studio_private to authenticated;
create function public.fvs_can_edit() returns boolean language sql stable security invoker set search_path='' as $$ select studio_private.fvs_can_edit() $$;
revoke all on function public.fvs_can_edit() from public,anon;
grant execute on function public.fvs_can_edit() to authenticated;

create table public.fvs_content(
 id text primary key check(id='home'),
 intro text not null check(length(trim(intro)) between 1 and 210),
 story text not null check(length(trim(story)) between 1 and 650),
 booking text not null check(length(trim(booking)) between 1 and 250),
 phone text not null check(phone ~ '^[6-9][0-9]{9}$'),
 instagram text not null check(instagram ~ '^[a-zA-Z0-9_.]{1,30}$')
);
create table public.fvs_media(
 id text primary key,
 title text not null check(length(trim(title)) between 1 and 70),
 category int not null check(category between 1 and 4),
 hidden boolean not null default false,
 kind text not null check(kind in ('photo','video')),
 path text unique,
 created_at timestamptz default now() not null,
 check((path is null and id ~ '^[0-9]{4}$' and kind='photo')
 or (path is not null and id ~ '^[a-f0-9-]{36}$' and split_part(path,'.',1)=id
 and ((kind='photo' and path ~ '^[a-f0-9-]{36}[.](jpg|png|webp)$')
 or (kind='video' and path ~ '^[a-f0-9-]{36}[.](mp4|webm)$'))))
);
alter table public.fvs_content enable row level security;
alter table public.fvs_media enable row level security;
revoke all on public.fvs_content,public.fvs_media from public,anon,authenticated;
grant select on public.fvs_content,public.fvs_media to anon,authenticated;
grant insert,update on public.fvs_content,public.fvs_media to authenticated;
create policy fvs_home_read on public.fvs_content for select to anon,authenticated using(true);
create policy fvs_gallery_read on public.fvs_media for select to anon,authenticated using(not hidden or path is null);
create policy fvs_home_staff on public.fvs_content for all to authenticated using((select studio_private.fvs_can_edit())) with check((select studio_private.fvs_can_edit()));
create policy fvs_media_staff on public.fvs_media for all to authenticated using((select studio_private.fvs_can_edit())) with check((select studio_private.fvs_can_edit()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('studio-gallery','studio-gallery',false,50000000,array['image/jpeg','image/png','image/webp','video/mp4','video/webm']);
create policy fvs_upload on storage.objects for insert to authenticated
 with check(bucket_id='studio-gallery' and name ~ '^[a-f0-9-]{36}[.](jpg|png|webp|mp4|webm)$' and (select studio_private.fvs_can_edit()));
create policy fvs_staff_files on storage.objects for select to authenticated
 using(bucket_id='studio-gallery' and storage.allow_only_operation('storage.object.get_authenticated') and (select studio_private.fvs_can_edit()));
create policy fvs_cleanup on storage.objects for delete to authenticated
 using(bucket_id='studio-gallery' and (select studio_private.fvs_can_edit()) and not exists
 (select 1 from public.fvs_media m where m.path=storage.objects.name));
create policy fvs_visible_download on storage.objects for select to anon,authenticated
 using(bucket_id='studio-gallery' and storage.allow_only_operation('storage.object.get_authenticated')
 and exists(select 1 from public.fvs_media m where m.path=storage.objects.name and not m.hidden));
