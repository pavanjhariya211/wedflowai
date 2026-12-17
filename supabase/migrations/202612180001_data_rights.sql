-- Data rights for launch (India DPDP Act 2023): people can delete a task, delete a wedding they
-- run, download a copy of their data, and delete their account.
--
-- Account deletion removes the person's profile, sign-in, personal tasks, feedback, AI usage
-- records and every invitation sent to their email. Weddings nobody else uses are deleted
-- outright. In weddings other people still use, the plan stays for them: the person's
-- memberships are removed, shared tasks they owned move to a remaining editor, and admin duties
-- move to a remaining member so nobody is locked out. Records of who created a ceremony, task or
-- invitation, and who made a change, are kept but no longer point to anyone.

-- 1. "Created by" and "changed by" columns become optional and are cleared when a profile goes.
alter table public.ceremonies alter column created_by drop not null,
 drop constraint ceremonies_created_by_fkey,
 add constraint ceremonies_created_by_fkey foreign key (created_by) references public.profiles(id) on delete set null;
alter table public.invitations alter column created_by drop not null,
 drop constraint invitations_created_by_fkey,
 add constraint invitations_created_by_fkey foreign key (created_by) references public.profiles(id) on delete set null;
alter table public.activity_events alter column actor_id drop not null,
 drop constraint activity_events_actor_id_fkey,
 add constraint activity_events_actor_id_fkey foreign key (actor_id) references public.profiles(id) on delete set null;
alter table public.planning_tasks alter column created_by drop not null,
 drop constraint planning_tasks_created_by_fkey,
 add constraint planning_tasks_created_by_fkey foreign key (created_by) references public.profiles(id) on delete set null;
alter table public.task_history alter column actor_id drop not null,
 drop constraint task_history_actor_id_fkey,
 add constraint task_history_actor_id_fkey foreign key (actor_id) references public.profiles(id) on delete set null;

-- 2. Delete one task. Same rights as editing it: an editor of its workspace who can see it
-- (personal tasks only by their owner). History and ceremony links go with it.
create function public.wf_task_delete(p_id uuid,p_version integer) returns void
language plpgsql security definer set search_path='' as $$
 declare t public.planning_tasks;
 begin
 if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
 select * into t from public.planning_tasks where id=p_id;
 if not found then raise exception 'Task no longer exists' using errcode='40001'; end if;
 perform 1 from public.workspaces where id=t.workspace_id for update;
 select * into t from public.planning_tasks where id=p_id for update;
 if not found then raise exception 'Task no longer exists' using errcode='40001'; end if;
 if not public.wf_task_read(t.id) or not public.wf_can_edit(t.workspace_id) then raise exception 'Access denied' using errcode='42501'; end if;
 if t.version<>p_version then raise exception 'Refresh first' using errcode='40001'; end if;
 delete from public.planning_tasks where id=p_id;
 -- Personal tasks leave no trace that other members could read.
 if not t.personal then
  insert into public.activity_events(wedding_id,workspace_id,actor_id,action,entity_id)
  values(t.wedding_id,t.workspace_id,auth.uid(),'task_deleted',p_id);
 end if;
 end;
$$;

-- 3. Delete a whole wedding, for everyone in it. Wedding admins only; the caller must repeat the
-- wedding's current title so a stray call cannot wipe a plan.
create function public.wf_delete_wedding(p_id uuid,p_title text) returns void
language plpgsql security definer set search_path='' as $$
 declare w public.weddings;
 begin
 if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
 select * into w from public.weddings where id=p_id for update;
 if not found or not public.wf_admin(p_id) then raise exception 'Access denied' using errcode='42501'; end if;
 if btrim(coalesce(p_title,''))<>w.title then raise exception 'Type the wedding name exactly to delete it' using errcode='22023'; end if;
 perform 1 from public.workspaces where wedding_id=p_id order by id for update;
 delete from public.weddings where id=p_id;
 end;
$$;

-- 4. A copy of everything Wedflow holds about the caller, plus the wedding plans they can see.
create function public.wf_export_my_data() returns jsonb
language plpgsql stable security definer set search_path='' as $$
 declare me uuid:=auth.uid(); result jsonb;
 begin
 if me is null then raise exception 'Sign in required' using errcode='42501'; end if;
 select jsonb_build_object(
  'exported_at',now(),
  'about','Wedflow data export. It holds your account details and the wedding plans you can see in the app.',
  'account',(select jsonb_build_object('id',u.id,'email',u.email,'created_at',u.created_at,'last_sign_in_at',u.last_sign_in_at,
    'display_name',(select display_name from public.profiles where id=me),
    'consent',coalesce(u.raw_user_meta_data->'consent','null'::jsonb)) from auth.users u where u.id=me),
  'weddings',coalesce((select jsonb_agg(jsonb_build_object(
    'wedding',to_jsonb(w),
    'your_role',wm.role,
    'spaces',(select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'kind',s.kind,
       'your_role',(select m.role from public.workspace_memberships m where m.workspace_id=s.id and m.user_id=me)) order by s.kind desc,s.name),'[]')
       from public.workspaces s where s.wedding_id=w.id),
    'members',(select coalesce(jsonb_agg(jsonb_build_object('space_id',m.workspace_id,'name',p.display_name,'role',m.role,'is_you',m.user_id=me)),'[]')
       from public.workspace_memberships m join public.workspaces s on s.id=m.workspace_id join public.profiles p on p.id=m.user_id
       where s.wedding_id=w.id and public.wf_can_read(s.id)),
    'ceremonies',(select coalesce(jsonb_agg(to_jsonb(c) order by c.start_date),'[]') from public.ceremonies c
       where c.wedding_id=w.id and public.wf_can_read(c.workspace_id)),
    'tasks',(select coalesce(jsonb_agg(to_jsonb(t)||jsonb_build_object('ceremony_ids',
       (select coalesce(jsonb_agg(tc.ceremony_id),'[]') from public.task_ceremonies tc where tc.task_id=t.id)) order by t.due_date nulls last,t.created_at),'[]')
       from public.planning_tasks t where t.wedding_id=w.id and public.wf_can_read(t.workspace_id) and (not t.personal or t.owner_id=me)),
    'invitations_you_sent',(select coalesce(jsonb_agg(jsonb_build_object('email',i.email,'role',i.role,'space_id',i.workspace_id,
       'expires_at',i.expires_at,'accepted_at',i.accepted_at,'revoked_at',i.revoked_at)),'[]')
       from public.invitations i join public.workspaces s on s.id=i.workspace_id where s.wedding_id=w.id and i.created_by=me)
   ) order by w.created_at) from public.weddings w join public.wedding_memberships wm on wm.wedding_id=w.id and wm.user_id=me),'[]'),
  'feedback_you_sent',coalesce((select jsonb_agg(jsonb_build_object('kind',f.kind,'rating',f.rating,'message',f.message,'screen',f.screen,
    'contact_ok',f.contact_ok,'created_at',f.created_at) order by f.created_at) from public.app_feedback f where f.user_id=me),'[]'),
  'ai_planner_uses_last_2_days',(select count(*) from public.planner_ai_attempts where user_id=me)
 ) into result;
 return result;
 end;
$$;

-- 5. Delete the caller's account and personal data (see the header for what stays for others).
create function public.wf_delete_my_account() returns void
language plpgsql security definer set search_path='' as $$
 declare me uuid:=auth.uid(); my_email text; wid uuid; sid uuid; heir uuid; t record;
 begin
 if me is null then raise exception 'Sign in required' using errcode='42501'; end if;
 select lower(email) into my_email from auth.users where id=me;
 -- Serialise with a second deletion request from another device.
 perform pg_advisory_xact_lock(hashtextextended(me::text,7311));
 for wid in select wedding_id from public.wedding_memberships where user_id=me order by wedding_id loop
  perform 1 from public.weddings where id=wid for update;
  perform 1 from public.workspaces where wedding_id=wid order by id for update;
  if not exists(select 1 from public.wedding_memberships where wedding_id=wid and user_id<>me) then
   delete from public.weddings where id=wid;   -- nobody else uses it
   continue;
  end if;
  -- Keep every workspace the person ran managed by someone.
  for sid in select m.workspace_id from public.workspace_memberships m join public.workspaces s on s.id=m.workspace_id
   where s.wedding_id=wid and m.user_id=me and m.role='admin' loop
   if not exists(select 1 from public.workspace_memberships where workspace_id=sid and user_id<>me and role='admin') then
    update public.workspace_memberships set role='admin' where workspace_id=sid and user_id=(
     select user_id from public.workspace_memberships where workspace_id=sid and user_id<>me
     order by case role when 'member' then 0 else 1 end,user_id limit 1);
   end if;
  end loop;
  -- Keep the wedding itself administered, preferring someone who already runs a space.
  if not exists(select 1 from public.wedding_memberships where wedding_id=wid and user_id<>me and role='admin') then
   select wm.user_id into heir from public.wedding_memberships wm where wm.wedding_id=wid and wm.user_id<>me
   order by exists(select 1 from public.workspace_memberships m join public.workspaces s on s.id=m.workspace_id
    where s.wedding_id=wid and m.user_id=wm.user_id and m.role='admin') desc, wm.user_id limit 1;
   update public.wedding_memberships set role='admin' where wedding_id=wid and user_id=heir;
  end if;
  update public.weddings set creator_id=(select user_id from public.wedding_memberships where wedding_id=wid and user_id<>me
   and role='admin' order by user_id limit 1),version=version+1 where id=wid and creator_id=me;
  -- Personal tasks are the person's own data.
  delete from public.planning_tasks where wedding_id=wid and personal and owner_id=me;
  -- Shared tasks stay with the family, owned by a remaining editor of the same space.
  for t in select id,workspace_id from public.planning_tasks where wedding_id=wid and owner_id=me loop
   update public.planning_tasks set owner_id=coalesce(
    (select m.user_id from public.workspace_memberships m where m.workspace_id=t.workspace_id and m.user_id<>me
      and m.role in ('admin','member') order by case m.role when 'admin' then 0 else 1 end,m.user_id limit 1),
    (select m.user_id from public.workspace_memberships m join public.workspaces s on s.id=m.workspace_id
      where s.wedding_id=wid and m.user_id<>me and m.role in ('admin','member') and exists(
      select 1 from public.workspaces x where x.id=t.workspace_id and x.kind='shared') order by m.user_id limit 1),
    (select user_id from public.wedding_memberships where wedding_id=wid and user_id<>me and role='admin' order by user_id limit 1)),
    version=version+1 where id=t.id;
  end loop;
  delete from public.workspace_memberships m using public.workspaces s where s.id=m.workspace_id and s.wedding_id=wid and m.user_id=me;
  delete from public.wedding_memberships where wedding_id=wid and user_id=me;
 end loop;
 -- Invitations: those sent to this email hold it, so they go. Unused ones this person sent stop working.
 delete from public.invitations where lower(email)=my_email;
 update public.invitations set revoked_at=now() where created_by=me and accepted_at is null and revoked_at is null;
 delete from public.app_feedback where user_id=me;
 delete from public.planner_ai_attempts where user_id=me;
 delete from public.profiles where id=me;     -- clears "created by" / "changed by" links
 delete from auth.users where id=me;          -- sign-in, sessions and identities
 end;
$$;

revoke all on function public.wf_task_delete(uuid,integer),public.wf_delete_wedding(uuid,text),
 public.wf_export_my_data(),public.wf_delete_my_account() from public,anon;
grant execute on function public.wf_task_delete(uuid,integer),public.wf_delete_wedding(uuid,text),
 public.wf_export_my_data(),public.wf_delete_my_account() to authenticated;
