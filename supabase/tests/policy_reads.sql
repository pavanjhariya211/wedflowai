-- Read policies rewritten in 202612170003 must keep exactly the same visibility.
reset role;
insert into auth.users(id,email) values
 ('9f000000-0000-4000-8000-000000000001','pol-owner@example.invalid'),
 ('9f000000-0000-4000-8000-000000000002','pol-member@example.invalid'),
 ('9f000000-0000-4000-8000-000000000003','pol-stranger@example.invalid');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"9f000000-0000-4000-8000-000000000001","email":"pol-owner@example.invalid","role":"authenticated"}',true);
select public.wf_create_wedding('9f100000-0000-4000-8000-000000000001','Policy fixture','2027-12-12','2026-12-17','',null,'shared','single','Pol Owner');
insert into wf_test_state select 'pol-s',id::text from public.workspaces where wedding_id='9f100000-0000-4000-8000-000000000001';
insert into wf_test_state values('pol-inv',public.wf_invite((select value::uuid from wf_test_state where key='pol-s'),'pol-member@example.invalid','member'));
select public.wf_invite((select value::uuid from wf_test_state where key='pol-s'),'pol-pending@example.invalid','viewer');
select public.wf_task_save(jsonb_build_object('id','9f200000-0000-4000-8000-000000000001','workspace_id',(select value from wf_test_state where key='pol-s'),
 'title','Owner private note','category','Gifts','owner_id',auth.uid(),'personal',true),null);
select public.wf_task_save(jsonb_build_object('id','9f200000-0000-4000-8000-000000000002','workspace_id',(select value from wf_test_state where key='pol-s'),
 'title','Shared task','category','Venue','owner_id',auth.uid(),'personal',false),null);
do $$ begin
 assert (select count(*)=2 from public.invitations where workspace_id=(select value::uuid from wf_test_state where key='pol-s')),'Manager sees invitations';
 assert (select count(*)=2 from public.planning_tasks where wedding_id='9f100000-0000-4000-8000-000000000001'),'Owner reads own personal and shared tasks';
 assert exists(select 1 from public.profiles where id=auth.uid()),'Own profile is readable';
end $$;

select set_config('request.jwt.claims','{"sub":"9f000000-0000-4000-8000-000000000002","email":"pol-member@example.invalid","role":"authenticated"}',true);
select public.wf_accept_invite((select value from wf_test_state where key='pol-inv'),'Pol Member');
do $$ begin
 assert (select count(*)=2 from public.profiles where id in ('9f000000-0000-4000-8000-000000000001','9f000000-0000-4000-8000-000000000002')),'Co-member profiles are readable';
 assert not exists(select 1 from public.invitations where workspace_id=(select value::uuid from wf_test_state where key='pol-s')),'Plain member cannot read invitations';
 assert (select count(*)=1 from public.planning_tasks where wedding_id='9f100000-0000-4000-8000-000000000001'),'Member cannot read the owner''s personal task';
end $$;

select set_config('request.jwt.claims','{"sub":"9f000000-0000-4000-8000-000000000003","email":"pol-stranger@example.invalid","role":"authenticated"}',true);
select public.wf_profile('Stranger');
do $$ begin
 assert (select count(*)=1 from public.profiles where id::text like '9f000000%'),'Stranger sees only their own profile';
 assert not exists(select 1 from public.invitations where workspace_id=(select value::uuid from wf_test_state where key='pol-s')),'Stranger cannot read invitations';
 assert not exists(select 1 from public.planning_tasks where wedding_id='9f100000-0000-4000-8000-000000000001'),'Stranger cannot read tasks';
end $$;
reset role;
