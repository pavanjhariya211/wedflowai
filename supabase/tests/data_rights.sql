-- Task and wedding deletion, data export and account deletion.
reset role;
insert into auth.users(id,email) values
 ('a1000000-0000-4000-8000-000000000001','dr-owner@example.invalid'),
 ('a1000000-0000-4000-8000-000000000002','dr-family-b@example.invalid'),
 ('a1000000-0000-4000-8000-000000000003','dr-helper@example.invalid'),
 ('a1000000-0000-4000-8000-000000000004','dr-solo@example.invalid'),
 ('a1000000-0000-4000-8000-000000000005','dr-pending@example.invalid');
set local role authenticated;

-- Owner creates a two-family wedding; family B gets its own admin, family A gets a helper.
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001","email":"dr-owner@example.invalid","role":"authenticated"}',true);
select public.wf_create_wedding('a1100000-0000-4000-8000-000000000001','Rights wedding','2027-12-12','2026-12-17','',null,'separate','multi','DR Owner');
insert into wf_test_state select 'dr-a',id::text from public.workspaces where wedding_id='a1100000-0000-4000-8000-000000000001' and name='Family A';
insert into wf_test_state select 'dr-b',id::text from public.workspaces where wedding_id='a1100000-0000-4000-8000-000000000001' and name='Family B';
insert into wf_test_state select 'dr-shared',id::text from public.workspaces where wedding_id='a1100000-0000-4000-8000-000000000001' and kind='shared';
insert into wf_test_state values('dr-inv-b',public.wf_invite((select value::uuid from wf_test_state where key='dr-b'),'dr-family-b@example.invalid','admin'));
insert into wf_test_state values('dr-inv-helper',public.wf_invite((select value::uuid from wf_test_state where key='dr-a'),'dr-helper@example.invalid','member'));
-- An unused invitation from the owner, which must stop working once the owner is gone.
insert into wf_test_state values('dr-inv-pending',public.wf_invite((select value::uuid from wf_test_state where key='dr-a'),'dr-pending@example.invalid','member'));
select public.wf_task_save(jsonb_build_object('id','a1200000-0000-4000-8000-000000000001','workspace_id',(select value from wf_test_state where key='dr-a'),
 'title','Book caterer','category','Food','owner_id','a1000000-0000-4000-8000-000000000001','personal',false));
select public.wf_task_save(jsonb_build_object('id','a1200000-0000-4000-8000-000000000002','workspace_id',(select value from wf_test_state where key='dr-a'),
 'title','My private note','category','Personal','owner_id','a1000000-0000-4000-8000-000000000001','personal',true));
select public.wf_task_save(jsonb_build_object('id','a1200000-0000-4000-8000-000000000003','workspace_id',(select value from wf_test_state where key='dr-shared'),
 'title','Shared venue visit','category','Venue','owner_id','a1000000-0000-4000-8000-000000000001','personal',false));
select public.wf_task_save(jsonb_build_object('id','a1200000-0000-4000-8000-000000000004','workspace_id',(select value from wf_test_state where key='dr-a'),
 'title','Throwaway','category','Misc','owner_id','a1000000-0000-4000-8000-000000000001','personal',false));
select public.wf_save_ceremony('a1300000-0000-4000-8000-000000000001','a1100000-0000-4000-8000-000000000001',(select value::uuid from wf_test_state where key='dr-a'),
 'Haldi','2027-12-10','2027-12-10',true,null,null,'Home');
select public.wf_submit_feedback('idea',null,'Owner feedback','/settings','web','0.1.0',false);

select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000002","email":"dr-family-b@example.invalid","role":"authenticated"}',true);
select public.wf_accept_invite((select value from wf_test_state where key='dr-inv-b'),'DR Family B');
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000003","email":"dr-helper@example.invalid","role":"authenticated"}',true);
select public.wf_accept_invite((select value from wf_test_state where key='dr-inv-helper'),'DR Helper');

-- Task delete: needs the current version, editor rights, and visibility of personal tasks.
select pg_temp.expect_error($q$select public.wf_task_delete('a1200000-0000-4000-8000-000000000002',1)$q$,'42501');  -- someone else's personal task
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000002","email":"dr-family-b@example.invalid","role":"authenticated"}',true);
select pg_temp.expect_error($q$select public.wf_task_delete('a1200000-0000-4000-8000-000000000004',1)$q$,'42501');  -- other family's task
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000003","email":"dr-helper@example.invalid","role":"authenticated"}',true);
select pg_temp.expect_error($q$select public.wf_task_delete('a1200000-0000-4000-8000-000000000004',7)$q$,'40001');  -- stale version
select public.wf_task_delete('a1200000-0000-4000-8000-000000000004',1);
do $$ begin
 assert not exists(select 1 from public.planning_tasks where id='a1200000-0000-4000-8000-000000000004'),'Task was deleted';
end $$;

-- Wedding delete: admins only, and the title must match.
select pg_temp.expect_error($q$select public.wf_delete_wedding('a1100000-0000-4000-8000-000000000001','Rights wedding')$q$,'42501');
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001","email":"dr-owner@example.invalid","role":"authenticated"}',true);
select pg_temp.expect_error($q$select public.wf_delete_wedding('a1100000-0000-4000-8000-000000000001','Wrong name')$q$,'22023');

-- Export: the owner sees their account, wedding, personal task and feedback; family B's helper does not see A's private items.
do $$ declare e jsonb:=public.wf_export_my_data(); begin
 assert e->'account'->>'email'='dr-owner@example.invalid','Export has the account';
 assert jsonb_path_exists(e,'$.weddings[*].tasks[*] ? (@.title=="My private note")'),'Export has own personal task';
 assert jsonb_path_exists(e,'$.feedback_you_sent[*] ? (@.message=="Owner feedback")'),'Export has own feedback';
end $$;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000002","email":"dr-family-b@example.invalid","role":"authenticated"}',true);
do $$ declare e jsonb:=public.wf_export_my_data(); begin
 assert not jsonb_path_exists(e,'$.weddings[*].tasks[*] ? (@.title=="My private note" || @.title=="Book caterer")'),'Export respects family privacy';
 assert not jsonb_path_exists(e,'$.weddings[*].ceremonies[*] ? (@.title=="Haldi")'),'Export hides other family ceremonies';
 assert jsonb_path_exists(e,'$.weddings[*].tasks[*] ? (@.title=="Shared venue visit")'),'Export includes shared tasks';
end $$;
set local role anon;
select pg_temp.expect_error($q$select public.wf_export_my_data()$q$,'42501');
select pg_temp.expect_error($q$select public.wf_delete_my_account()$q$,'42501');
set local role authenticated;

-- A solo user's wedding disappears entirely with their account.
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000004","email":"dr-solo@example.invalid","role":"authenticated"}',true);
select public.wf_create_wedding('a1100000-0000-4000-8000-000000000002','Solo wedding','2027-12-12','2026-12-17','',null,'shared','single','Solo');
select public.wf_delete_my_account();
reset role;
do $$ begin
 assert not exists(select 1 from public.weddings where id='a1100000-0000-4000-8000-000000000002'),'Solo wedding deleted';
 assert not exists(select 1 from public.profiles where id='a1000000-0000-4000-8000-000000000004'),'Solo profile deleted';
 assert not exists(select 1 from auth.users where id='a1000000-0000-4000-8000-000000000004'),'Solo sign-in deleted';
end $$;

-- The owner of a shared wedding deletes their account: the plan stays for the others.
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000001","email":"dr-owner@example.invalid","role":"authenticated"}',true);
select public.wf_delete_my_account();
reset role;
do $$ begin
 assert not exists(select 1 from auth.users where id='a1000000-0000-4000-8000-000000000001'),'Owner sign-in deleted';
 assert not exists(select 1 from public.profiles where id='a1000000-0000-4000-8000-000000000001'),'Owner profile deleted';
 assert exists(select 1 from public.weddings where id='a1100000-0000-4000-8000-000000000001'),'Shared wedding kept for others';
 assert not exists(select 1 from public.planning_tasks where id='a1200000-0000-4000-8000-000000000002'),'Personal task deleted';
 assert (select owner_id from public.planning_tasks where id='a1200000-0000-4000-8000-000000000001')='a1000000-0000-4000-8000-000000000003','Family task moved to remaining family editor';
 assert (select owner_id from public.planning_tasks where id='a1200000-0000-4000-8000-000000000003') is not null,'Shared task has an owner';
 assert (select created_by from public.ceremonies where id='a1300000-0000-4000-8000-000000000001') is null,'Ceremony creator link cleared';
 assert (select role from public.workspace_memberships where workspace_id=(select value::uuid from wf_test_state where key='dr-a')
   and user_id='a1000000-0000-4000-8000-000000000003')='admin','Family A has a new admin';
 assert (select count(*) from public.wedding_memberships where wedding_id='a1100000-0000-4000-8000-000000000001' and role='admin')=1,'Wedding has one admin';
 assert (select creator_id from public.weddings where id='a1100000-0000-4000-8000-000000000001')=
   (select user_id from public.wedding_memberships where wedding_id='a1100000-0000-4000-8000-000000000001' and role='admin'),'Wedding ownership moved to the new admin';
 assert (select creator_id from public.weddings where id='a1100000-0000-4000-8000-000000000001')='a1000000-0000-4000-8000-000000000002','Space admin preferred as heir';
 assert not exists(select 1 from public.invitations where lower(email)='dr-owner@example.invalid'),'Invitations to the deleted email removed';
 assert not exists(select 1 from public.app_feedback where message='Owner feedback'),'Feedback deleted';
 assert not exists(select 1 from public.activity_events where actor_id='a1000000-0000-4000-8000-000000000001'),'Activity no longer points to the person';
end $$;
-- The owner's unused invitation no longer admits anyone.
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000005","email":"dr-pending@example.invalid","role":"authenticated"}',true);
select pg_temp.expect_error($q$select public.wf_accept_invite((select value from wf_test_state where key='dr-inv-pending'),'Late')$q$,'42501');
-- The remaining family can still edit and finally delete the wedding.
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000003","email":"dr-helper@example.invalid","role":"authenticated"}',true);
select public.wf_task_save(jsonb_build_object('id','a1200000-0000-4000-8000-000000000001','workspace_id',(select value from wf_test_state where key='dr-a'),
 'title','Book caterer (confirmed)','category','Food','owner_id','a1000000-0000-4000-8000-000000000003','personal',false),
 (select version from public.planning_tasks where id='a1200000-0000-4000-8000-000000000001'));
select set_config('request.jwt.claims','{"sub":"a1000000-0000-4000-8000-000000000002","email":"dr-family-b@example.invalid","role":"authenticated"}',true);
select public.wf_delete_wedding('a1100000-0000-4000-8000-000000000001','Rights wedding');
reset role;
do $$ begin
 assert not exists(select 1 from public.weddings where id='a1100000-0000-4000-8000-000000000001'),'Wedding deleted by new admin';
 assert not exists(select 1 from public.planning_tasks where wedding_id='a1100000-0000-4000-8000-000000000001'),'Wedding tasks deleted';
end $$;
