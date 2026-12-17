insert into auth.users(id,email) values ('9a000000-0000-4000-8000-000000000001','feedback@example.invalid');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"9a000000-0000-4000-8000-000000000001","email":"feedback@example.invalid","role":"authenticated"}',true);
select public.wf_submit_feedback('idea',4::smallint,'  Please add reminders  ','/tasks','web','0.1.0',true);
-- Users cannot read anyone's feedback, including their own.
select pg_temp.expect_error($q$select * from public.app_feedback$q$,'42501');
-- Cooldown, invalid input and anonymous calls are refused.
select pg_temp.expect_error($q$select public.wf_submit_feedback('idea',null,'Second message','/','web','0.1.0',false)$q$,'54000');
reset role;
update public.app_feedback set created_at=now()-interval '1 hour' where user_id='9a000000-0000-4000-8000-000000000001';
set local role authenticated;
select pg_temp.expect_error($q$select public.wf_submit_feedback('idea',null,'  ','/','web','0.1.0',false)$q$,'22023');
select pg_temp.expect_error($q$select public.wf_submit_feedback('spam',null,'Bad category','/','web','0.1.0',false)$q$,'23514');
select pg_temp.expect_error($q$select public.wf_submit_feedback('idea',9::smallint,'Bad rating','/','web','0.1.0',false)$q$,'23514');
set local role anon;
select pg_temp.expect_error($q$select public.wf_submit_feedback('idea',null,'Anonymous','/','web','0.1.0',false)$q$,'42501');
reset role;
do $$ begin
 if (select count(*) from public.app_feedback where user_id='9a000000-0000-4000-8000-000000000001' and message='Please add reminders' and contact_ok and rating=4) <> 1
 then raise exception 'feedback row was not stored as trimmed'; end if;
end $$;
