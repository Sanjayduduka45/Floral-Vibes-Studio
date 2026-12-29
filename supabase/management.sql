grant delete on public.fvs_media,public.fvs_content to authenticated;
create policy fvs_remove_file on storage.objects for select to authenticated using(
 bucket_id='studio-gallery' and storage.allow_only_operation('storage.object.delete_many')
 and (select studio_private.fvs_can_edit()));
create table public.fvs_reviews(
 id text primary key default gen_random_uuid()::text,
 name text not null check(length(trim(name)) between 1 and 90),
 body text not null check(length(body)<=600),
 rating int not null check(rating between 1 and 5),
 source text not null check(source in ('Google','Customer')),
 created_at timestamptz default now() not null
);
alter table public.fvs_reviews enable row level security;
revoke all on public.fvs_reviews from public,anon,authenticated;
grant select on public.fvs_reviews to anon,authenticated;
grant insert,update,delete on public.fvs_reviews to authenticated;
create policy fvs_reviews_visible on public.fvs_reviews for select to anon,authenticated using(true);
create policy fvs_reviews_staff on public.fvs_reviews for all to authenticated using((select studio_private.fvs_can_edit())) with check((select studio_private.fvs_can_edit()));
insert into public.fvs_reviews(id,name,body,rating,source) select id,name,body,rating,source from jsonb_to_recordset($seed$[{"id":"google0","name":"Mevada Khushi","body":"If you want classy and aesthetic flower decor without any stress, these are the people to call in surat ✨🌺","rating":5,"source":"Google","status":"published"},{"id":"google1","name":"Naresh Kyatham","body":"Hands down the best floral decoration team in Surat everything looked super fresh aesthetic and modern","rating":5,"source":"Google","status":"published"},{"id":"google2","name":"Pranay Gundu","body":"Their floral arrangements bring so much elegance and freshness to every event. Highly recommended! 🌸✨","rating":5,"source":"Google","status":"published"},{"id":"google3","name":"shreEKanth shree","body":"The floral art is amazing and so creative just book your floral event at your Neighborhood floral decorator floralvibe studio highly recommend !!","rating":5,"source":"Google","status":"published"},{"id":"google4","name":"Sanjay Duduka","body":"Very happy with the work of Floral Vibe Studio. They did the work very well, the output was very good and the decoration was very beautiful. Happy with their work and will recommend them to everyone.","rating":5,"source":"Google","status":"published"},{"id":"google5","name":"HARI KRISHNA08","body":"Absolutely love @floralvibe.studio! Their floral arrangements bring so much elegance and freshness to every event.","rating":5,"source":"Google","status":"published"},{"id":"google6","name":"Sakshi Janjirala","body":"","rating":5,"source":"Google","status":"published"},{"id":"google7","name":"Esha Chilkamari","body":"","rating":5,"source":"Google","status":"published"}]$seed$::jsonb) as x(id text,name text,body text,rating int,source text);
