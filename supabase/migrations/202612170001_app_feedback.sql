-- In-app feedback from signed-in users. Kept deliberately small: the message, a
-- category, an optional 1-5 rating, the screen it was sent from, platform and app
-- version, and whether the sender agreed to be contacted. No wedding data, device
-- identifiers or IP addresses. App roles can only submit, never read.
create table public.app_feedback (
 id bigint generated always as identity primary key,
 user_id uuid references auth.users(id) on delete set null,
 kind text not null check (kind in ('idea','problem','praise','other')),
 rating smallint check (rating between 1 and 5),
 message text not null check (char_length(message) between 3 and 2000),
 screen text check (char_length(screen) <= 60),
 platform text check (platform in ('web','ios','android')),
 app_version text check (char_length(app_version) <= 20),
 contact_ok boolean not null default false,
 created_at timestamptz not null default now()
);
create index on public.app_feedback(created_at desc);
create index on public.app_feedback(user_id,created_at);
alter table public.app_feedback enable row level security;
revoke all on public.app_feedback from public,anon,authenticated;

create function public.wf_submit_feedback(p_kind text,p_rating smallint,p_message text,p_screen text,
 p_platform text,p_app_version text,p_contact_ok boolean) returns bigint
language plpgsql security definer set search_path='' as $$
 declare v_id bigint; v_message text := btrim(coalesce(p_message,''));
 begin
 if auth.uid() is null then raise exception 'Access denied' using errcode='42501'; end if;
 if char_length(v_message) < 3 or char_length(v_message) > 2000 then
  raise exception 'Feedback must be 3 to 2000 characters' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,195));
 if exists(select 1 from public.app_feedback where user_id=auth.uid() and created_at>now()-interval '15 seconds')
 or (select count(*) from public.app_feedback where user_id=auth.uid() and created_at>now()-interval '1 day')>=20
 then raise exception 'Please try later' using errcode='54000'; end if;
 insert into public.app_feedback(user_id,kind,rating,message,screen,platform,app_version,contact_ok)
 values(auth.uid(),p_kind,p_rating,v_message,nullif(left(btrim(coalesce(p_screen,'')),60),''),p_platform,
  nullif(left(btrim(coalesce(p_app_version,'')),20),''),coalesce(p_contact_ok,false))
 returning id into v_id;
 return v_id;
 end;
$$;
revoke all on function public.wf_submit_feedback(text,smallint,text,text,text,text,boolean) from public,anon;
grant execute on function public.wf_submit_feedback(text,smallint,text,text,text,text,boolean) to authenticated;
