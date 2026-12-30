alter table public.fvs_media add column starting_price integer
 check (starting_price between 1 and 9999999 and kind='photo' or starting_price is null);

create table public.fvs_totals (
 design text primary key,
 views bigint not null default 0,
 whatsapp bigint not null default 0
);
alter table public.fvs_totals enable row level security;
revoke all on public.fvs_totals from public,anon,authenticated;
grant select on public.fvs_totals to authenticated;
create policy staff_totals on public.fvs_totals for select to authenticated
 using ((select studio_private.fvs_can_edit()));

create function public.fvs_count_event(design_id text, event_type text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if event_type is null or event_type not in ('view','whatsapp') or design_id is null then return; end if;
 if design_id='studio' then
   if event_type <> 'whatsapp' then return; end if;
 elsif not coalesce((select not hidden and kind='photo' from public.fvs_media where id=design_id),
   design_id ~ '^7(48[2-8]|49[0-9]|50[0-5])$') then return;
 end if;
 insert into public.fvs_totals as t(design,views,whatsapp)
 values(design_id,(event_type='view')::int,(event_type='whatsapp')::int)
 on conflict(design) do update set views=t.views+excluded.views, whatsapp=t.whatsapp+excluded.whatsapp;
end $$;
revoke all on function public.fvs_count_event(text,text) from public;
grant execute on function public.fvs_count_event(text,text) to anon,authenticated;
