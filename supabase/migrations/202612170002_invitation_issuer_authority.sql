-- Security hardening: an invitation only grants access while its issuer could still issue it.
-- Closes two gaps in wf_accept_invite:
--  1. A wedding creator could keep a second "bootstrap" admin invitation for an empty family
--     workspace (for example to their own email) and accept it after that family's real admin
--     joined, gaining that family's private plans.
--  2. Invitations from an admin who was later demoted or removed still admitted people.
create function public.wf_issuer_can_admit(p_workspace uuid,p_issuer uuid,p_role text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.workspaces s
  join public.wedding_memberships wm on wm.wedding_id=s.wedding_id and wm.user_id=p_issuer
  where s.id=p_workspace and (
   exists(select 1 from public.workspace_memberships m where m.workspace_id=s.id and m.user_id=p_issuer and m.role='admin')
   or (s.kind='shared' and wm.role='admin')
   or (s.kind='family' and wm.role='admin' and p_role='admin'
       and not exists(select 1 from public.workspace_memberships m where m.workspace_id=s.id))));
$$;
revoke all on function public.wf_issuer_can_admit(uuid,uuid,text) from public,anon,authenticated;

create or replace function public.wf_accept_invite(p_token text,p_name text) returns uuid language plpgsql security definer set search_path='' as $$
 declare i public.invitations; wid uuid; sid uuid;
 begin
 if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
 select workspace_id into sid from public.invitations where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex');
 perform 1 from public.workspaces where id=sid for update;
 select * into i from public.invitations where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') for update;
 if not found or i.revoked_at is not null or i.expires_at<=now() or i.email<>lower(coalesce(auth.jwt()->>'email',''))
 then raise exception 'Invitation is invalid, expired or belongs to another email' using errcode='42501'; end if;
 select wedding_id into wid from public.workspaces where id=i.workspace_id for update;
 if i.accepted_at is not null then
  if exists(select 1 from public.workspace_memberships where workspace_id=i.workspace_id and user_id=auth.uid()) then return wid; end if;
  raise exception 'Invitation already used' using errcode='42501';
 end if;
 if not public.wf_issuer_can_admit(i.workspace_id,i.created_by,i.role) then
  raise exception 'Invitation is invalid, expired or belongs to another email' using errcode='42501';
 end if;
 perform public.wf_profile(p_name);
 insert into public.wedding_memberships values(wid,auth.uid(),'member') on conflict do nothing;
 insert into public.workspace_memberships values(i.workspace_id,auth.uid(),i.role)
 on conflict(workspace_id,user_id) do nothing;
 update public.invitations set accepted_at=now() where id=i.id;
 insert into public.activity_events(wedding_id,workspace_id,actor_id,action,entity_id)
 values(wid,i.workspace_id,auth.uid(),'invitation_accepted',i.id);
 return wid;
 end;
$$;
revoke all on function public.wf_accept_invite(text,text) from public,anon;
grant execute on function public.wf_accept_invite(text,text) to authenticated;
