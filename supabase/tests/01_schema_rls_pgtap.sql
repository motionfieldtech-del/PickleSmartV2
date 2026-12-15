\set ON_ERROR_STOP on

begin;
select plan(37);

select has_table('public', 'players', 'players table exists');
select has_table('public', 'activities', 'activities table exists');
select has_table('public', 'activity_participants', 'activity_participants table exists');
select has_table('public', 'grouping_snapshots', 'grouping_snapshots table exists');
select has_table('public', 'rotation_schedules', 'rotation_schedules table exists');

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname in ('players', 'activities', 'activity_participants', 'grouping_snapshots', 'rotation_schedules') and c.relrowsecurity),
  5,
  'RLS enabled on all five tables'
);

select is(
  (select count(*)::integer from pg_constraint where contype = 'p' and conrelid in (
    'public.players'::regclass,
    'public.activities'::regclass,
    'public.activity_participants'::regclass,
    'public.grouping_snapshots'::regclass,
    'public.rotation_schedules'::regclass
  )),
  5,
  'all five tables have primary keys'
);

select is(
  (select count(*)::integer from pg_constraint where contype = 'f' and conrelid in (
    'public.players'::regclass,
    'public.activities'::regclass,
    'public.activity_participants'::regclass,
    'public.grouping_snapshots'::regclass,
    'public.rotation_schedules'::regclass
  )),
  10,
  'all expected foreign keys exist'
);

select cmp_ok(
  (select count(*)::integer from pg_constraint where contype = 'c' and conrelid in (
    'public.players'::regclass,
    'public.activities'::regclass,
    'public.activity_participants'::regclass,
    'public.grouping_snapshots'::regclass,
    'public.rotation_schedules'::regclass
  )),
  '>=',
  15,
  'application check constraints were created'
);

select cmp_ok(
  (select count(*)::integer from pg_indexes where schemaname = 'public' and tablename in (
    'players', 'activities', 'activity_participants', 'grouping_snapshots', 'rotation_schedules'
  )),
  '>=',
  17,
  'primary, unique, and lookup indexes were created'
);

select is((select count(*)::integer from pg_policies where schemaname = 'public'), 15, 'exactly 15 RLS policies exist');
select is((select count(*)::integer from pg_policies where schemaname = 'public' and cmd = 'DELETE'), 0, 'no DELETE policy exists');
select ok(not has_table_privilege('authenticated', 'public.players', 'DELETE'), 'authenticated has no players DELETE grant');
select ok(not has_table_privilege('authenticated', 'public.activities', 'DELETE'), 'authenticated has no activities DELETE grant');
select ok(not has_table_privilege('authenticated', 'public.activity_participants', 'DELETE'), 'authenticated has no participant DELETE grant');

select ok(not has_function_privilege('authenticated', 'public.set_updated_at()', 'EXECUTE'), 'authenticated cannot execute set_updated_at');
select ok(has_function_privilege('authenticated', 'public.uuid_array_is_unique(uuid[])', 'EXECUTE'), 'authenticated can execute UUID CHECK helper');
select ok(has_function_privilege('authenticated', 'public.smallint_array_is_unique(smallint[])', 'EXECUTE'), 'authenticated can execute round CHECK helper');
select ok(has_function_privilege('authenticated', 'public.validate_picklesmart_rotation_schedule(jsonb,smallint,smallint)', 'EXECUTE'), 'authenticated can execute rotation CHECK validator');
select ok(not has_function_privilege('anon', 'public.set_updated_at()', 'EXECUTE'), 'anon cannot execute set_updated_at');
select ok(not has_function_privilege('anon', 'public.uuid_array_is_unique(uuid[])', 'EXECUTE'), 'anon cannot execute UUID CHECK helper');
select ok(not has_function_privilege('anon', 'public.smallint_array_is_unique(smallint[])', 'EXECUTE'), 'anon cannot execute round CHECK helper');
select ok(not has_function_privilege('anon', 'public.validate_picklesmart_rotation_schedule(jsonb,smallint,smallint)', 'EXECUTE'), 'anon cannot execute rotation CHECK validator');

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'host-a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'host-b@example.test');

set local role anon;
select throws_ok(
  $$select * from public.players$$,
  '42501',
  null,
  'anon cannot read formal players'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '', true);
select is_empty($$select id from public.players$$, 'authenticated without a user sees no formal data');
select throws_ok(
  $$insert into public.players (owner_id, name, skill_level, gender) values ('11111111-1111-1111-1111-111111111111', '未登入', 2.5, '男')$$,
  '42501',
  null,
  'authenticated without a user cannot insert formal data'
);

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select lives_ok(
  $$insert into public.activities (id, title) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '主持人 A 活動')$$,
  'host A can insert own activity'
);
select lives_ok(
  $$insert into public.players (id, name, skill_level, gender, legacy_local_id) values ('10000000-0000-0000-0000-000000000001', 'A 球友', 2.5, '男', 'real-a-01')$$,
  'host A can insert own player'
);

select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
select lives_ok(
  $$insert into public.activities (id, title) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '主持人 B 活動')$$,
  'host B can insert own activity'
);
select lives_ok(
  $$insert into public.players (id, name, skill_level, gender, legacy_local_id) values ('20000000-0000-0000-0000-000000000002', 'B 球友', 3.0, '女', 'real-b-01')$$,
  'host B can insert own player'
);

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select results_eq(
  $$select name from public.players order by name$$,
  array['A 球友'::text],
  'host A reads only host A data'
);
select is_empty(
  $$update public.players set name = '不應修改' where id = '20000000-0000-0000-0000-000000000002' returning id$$,
  'host A cannot update host B data'
);
select throws_ok(
  $$insert into public.players (owner_id, name, skill_level, gender) values ('22222222-2222-2222-2222-222222222222', '越權', 2.5, '男')$$,
  '42501',
  null,
  'host A cannot insert data owned by host B'
);
select throws_ok(
  $$delete from public.players where id = '10000000-0000-0000-0000-000000000001'$$,
  '42501',
  null,
  'authenticated cannot directly delete own player'
);
select lives_ok(
  $$update public.players set name = 'A 球友更新' where id = '10000000-0000-0000-0000-000000000001'$$,
  'updated_at trigger still works without direct helper execute permission'
);

reset role;
select ok(
  (select proconfig @> array['search_path=""'] from pg_proc where oid = 'public.add_new_player_to_activity(uuid,text,numeric,text,text,text)'::regprocedure),
  'add_new_player_to_activity search_path is empty'
);
select ok(
  (select proconfig @> array['search_path=""'] from pg_proc where oid = 'public.complete_picklesmart_activity(uuid,text)'::regprocedure),
  'complete_picklesmart_activity search_path is empty'
);

select * from finish();
rollback;
