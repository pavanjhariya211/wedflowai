-- An invitation is only as good as its issuer's authority at the moment it is accepted.
reset role;
insert into auth.users(id,email) values
 ('9e000000-0000-4000-8000-000000000001','inv-owner@example.invalid'),
 ('9e000000-0000-4000-8000-000000000002','inv-family-b@example.invalid'),
 ('9e000000-0000-4000-8000-000000000003','inv-guest@example.invalid'),
 ('9e000000-0000-4000-8000-000000000004','inv-helper@example.invalid');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"9e000000-0000-4000-8000-000000000001","email":"inv-owner@example.invalid","role":"authenticated"}',true);
select public.wf_create_wedding('9e100000-0000-4000-8000-000000000001','Issuer fixture','2027-12-12','2026-12-17','',null,'separate','multi','Inv Owner');
insert into wf_test_state select 'inv-a',id::text from public.workspaces where wedding_id='9e100000-0000-4000-8000-000000000001' and name='Family A';
insert into wf_test_state select 'inv-b',id::text from public.workspaces where wedding_id='9e100000-0000-4000-8000-000000000001' and name='Family B';
-- While family B is empty the wedding creator may bootstrap its first admin. Two bootstrap
-- invitations are issued: one for the real family B admin and one stale self-invitation.
insert into wf_test_state values('inv-b-real',public.wf_invite((select value::uuid from wf_test_state where key='inv-b'),'inv-family-b@example.invalid','admin'));
insert into wf_test_state values('inv-b-self',public.wf_invite((select value::uuid from wf_test_state where key='inv-b'),'inv-owner@example.invalid','admin'));
-- A family A invitation from the creator, who stays family A admin, keeps working.
insert into wf_test_state values('inv-a-guest',public.wf_invite((select value::uuid from wf_test_state where key='inv-a'),'inv-guest@example.invalid','admin'));

select set_config('request.jwt.claims','{"sub":"9e000000-0000-4000-8000-000000000002","email":"inv-family-b@example.invalid","role":"authenticated"}',true);
select public.wf_accept_invite((select value from wf_test_state where key='inv-b-real'),'Family B');

-- Family B now has an admin, so the creator's stale bootstrap invitation must not open family B.
select set_config('request.jwt.claims','{"sub":"9e000000-0000-4000-8000-000000000001","email":"inv-owner@example.invalid","role":"authenticated"}',true);
select pg_temp.expect_error($q$select public.wf_accept_invite((select value from wf_test_state where key='inv-b-self'),'Inv Owner')$q$,'42501');
do $$ begin
 assert not public.wf_can_read((select value::uuid from wf_test_state where key='inv-b')),'Stale bootstrap invitation cannot open another family';
end $$;

-- Invitations issued by an admin who later loses admin rights stop working.
select set_config('request.jwt.claims','{"sub":"9e000000-0000-4000-8000-000000000003","email":"inv-guest@example.invalid","role":"authenticated"}',true);
select public.wf_accept_invite((select value from wf_test_state where key='inv-a-guest'),'Guest');
insert into wf_test_state values('inv-a-helper',public.wf_invite((select value::uuid from wf_test_state where key='inv-a'),'inv-helper@example.invalid','member'));
select set_config('request.jwt.claims','{"sub":"9e000000-0000-4000-8000-000000000001","email":"inv-owner@example.invalid","role":"authenticated"}',true);
select public.wf_change_member((select value::uuid from wf_test_state where key='inv-a'),'9e000000-0000-4000-8000-000000000003','viewer');
select set_config('request.jwt.claims','{"sub":"9e000000-0000-4000-8000-000000000004","email":"inv-helper@example.invalid","role":"authenticated"}',true);
select pg_temp.expect_error($q$select public.wf_accept_invite((select value from wf_test_state where key='inv-a-helper'),'Helper')$q$,'42501');
do $$ begin
 assert not public.wf_member('9e100000-0000-4000-8000-000000000001'),'Demoted issuer cannot admit anyone';
end $$;
-- The internal helper is not callable by app roles.
select pg_temp.expect_error($q$select public.wf_issuer_can_admit((select value::uuid from wf_test_state where key='inv-b'),'9e000000-0000-4000-8000-000000000001','admin')$q$,'42501');
reset role;
