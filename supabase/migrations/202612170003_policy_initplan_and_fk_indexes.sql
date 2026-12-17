-- Audit follow-up (17 Dec 2026). No change to who can read what.
-- 1. Evaluate auth.uid() once per query instead of once per row in three read policies
--    (Supabase advisor 0003 auth_rls_initplan). The conditions are otherwise identical.
alter policy profile_read on public.profiles using(id=(select auth.uid()) or exists(
 select 1 from public.wedding_memberships m where m.user_id=profiles.id and public.wf_member(m.wedding_id)));
alter policy planning_read on public.planning_tasks
 using(public.wf_can_read(workspace_id) and (not personal or owner_id=(select auth.uid())));
alter policy invite_read on public.invitations using(public.wf_can_manage(workspace_id) or
 (created_by=(select auth.uid()) and public.wf_admin((select wedding_id from public.workspaces where id=workspace_id))));
-- 2. Index foreign keys that the app reads by (task history) or that cascade on delete
--    (ceremony and workspace removal). Tables are tiny today, so this is cheap to build.
create index if not exists task_history_task_idx on public.task_history(task_id,created_at desc);
create index if not exists task_ceremonies_ceremony_idx on public.task_ceremonies(ceremony_id);
create index if not exists planning_tasks_workspace_idx on public.planning_tasks(workspace_id,wedding_id);
create index if not exists ceremonies_workspace_idx on public.ceremonies(workspace_id,wedding_id);
create index if not exists activity_events_workspace_idx on public.activity_events(workspace_id);
