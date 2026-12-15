\set ON_ERROR_STOP on

begin;
select plan(19);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'host-a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'host-b@example.test');

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

insert into public.activities (id, title)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '保留測試活動');

select lives_ok(
  $$select * from public.add_new_player_to_activity(
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    '本場新增保留',
    2.5,
    '男',
    'A',
    'runtime-new-keep'
  )$$,
  'add_new_player_to_activity succeeds for own open activity'
);

select is(
  (select count(*)::integer from public.players where legacy_local_id = 'runtime-new-keep'),
  1,
  'RPC creates one formal player'
);

select is(
  (select count(*)::integer from public.activity_participants ap
   join public.players p on p.id = ap.player_id
   where p.legacy_local_id = 'runtime-new-keep'
     and ap.source = 'new_this_activity'
     and ap.checked_in_at is not null),
  1,
  'RPC creates one checked-in new_this_activity participant'
);

select is(
  (select soft_deleted_player_count from public.complete_picklesmart_activity(
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'keep'
  )),
  0,
  'keep completes without soft deleting players'
);

select ok(
  (select is_active and deleted_at is null from public.players where legacy_local_id = 'runtime-new-keep'),
  'keep leaves the new player active'
);

select ok(
  (select status = 'completed' and end_choice = 'keep' and completed_at is not null
   from public.activities where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  'keep records the completed activity state'
);

insert into public.activities (id, title)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '刪除測試活動');

insert into public.players (
  id,
  name,
  skill_level,
  gender,
  previous_group,
  legacy_local_id
) values (
  '10000000-0000-0000-0000-000000000010',
  '既有球友',
  3.0,
  '女',
  'B',
  'runtime-existing'
);

insert into public.activity_participants (
  activity_id,
  player_id,
  source,
  checked_in_at,
  previous_group,
  player_snapshot
) values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
  '10000000-0000-0000-0000-000000000010',
  'existing',
  now(),
  'B',
  jsonb_build_object(
    'schemaVersion', 1,
    'playerId', '10000000-0000-0000-0000-000000000010',
    'name', '既有球友',
    'skillLevel', 3.0,
    'gender', '女',
    'previousGroup', 'B'
  )
);

select throws_ok(
  $$select * from public.add_new_player_to_activity(
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    '玩家13',
    2.5,
    '男',
    'A',
    'demo-13'
  )$$,
  '23514',
  null,
  'Demo NPC legacy ID is rejected from formal players'
);

select is(
  (select count(*)::integer from public.players where legacy_local_id ~* '^demo-[0-9]+$'),
  0,
  'no Demo NPC row enters formal players'
);

select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
select throws_ok(
  $$select * from public.add_new_player_to_activity(
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    '越權新增',
    2.5,
    '男',
    'A',
    'runtime-cross-owner'
  )$$,
  'P0001',
  'Activity is not open for registration',
  'host B cannot add a player to host A activity'
);
select throws_ok(
  $$select * from public.complete_picklesmart_activity(
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    'keep'
  )$$,
  'P0001',
  'Activity not found or already completed',
  'host B cannot complete host A activity'
);

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select lives_ok(
  $$select * from public.add_new_player_to_activity(
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    '本場新增刪除',
    2.5,
    '男',
    'A',
    'runtime-new-delete'
  )$$,
  'add new player succeeds before delete_new completion'
);

select is(
  (select soft_deleted_player_count from public.complete_picklesmart_activity(
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    'delete_new'
  )),
  1,
  'delete_new soft deletes exactly one eligible new player'
);

select ok(
  (select not is_active and deleted_at is not null from public.players where legacy_local_id = 'runtime-new-delete'),
  'delete_new marks only this activity new player inactive'
);

select ok(
  (select is_active and deleted_at is null from public.players where legacy_local_id = 'runtime-existing'),
  'delete_new does not delete an existing player'
);

select ok(
  (select status = 'completed' and end_choice = 'delete_new' and completed_at is not null
   from public.activities where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2'),
  'delete_new records the completed activity state'
);

select is(
  (select count(*)::integer from public.activity_participants ap
   join public.players p on p.id = ap.player_id
   where p.legacy_local_id = 'runtime-new-delete'),
  1,
  'historical participant record remains after soft delete'
);

select ok(
  (select is_active from public.players where legacy_local_id = 'runtime-new-keep'),
  'delete_new does not affect player retained by a previous completed activity'
);

select ok(
  (select status = 'completed' and end_choice = 'keep'
   from public.activities where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  'delete_new does not affect historical activity state'
);

reset role;
set local role anon;
select throws_ok(
  $$select * from public.add_new_player_to_activity(
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    '匿名',
    2.5,
    '男',
    'A',
    'runtime-anon'
  )$$,
  '42501',
  null,
  'anon cannot execute business RPC'
);

reset role;
select * from finish();
rollback;
