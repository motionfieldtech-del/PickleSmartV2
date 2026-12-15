\set ON_ERROR_STOP on

begin;
select plan(17);

insert into auth.users (id, email)
values ('11111111-1111-1111-1111-111111111111', 'host-a@example.test');

create or replace function pg_temp.make_rotation_schedule(
  p_participant_count integer,
  p_fixed_rest boolean default false
)
returns jsonb
language plpgsql
as $$
declare
  v_active_count integer := case when p_participant_count between 8 and 11 then 8 else 12 end;
  v_rest_count integer := p_participant_count - v_active_count;
  v_participants text[];
  v_active text[];
  v_resting text[];
  v_rounds jsonb := '[]'::jsonb;
  v_courts jsonb;
  v_round_number integer;
  v_court_number integer;
  v_offset integer;
  v_index integer;
begin
  select array_agg('00000000-0000-0000-0000-' || lpad(i::text, 12, '0') order by i)
  into v_participants
  from generate_series(1, p_participant_count) as i;

  for v_round_number in 1..4 loop
    v_resting := array[]::text[];

    if p_fixed_rest and v_rest_count > 0 then
      for v_offset in 0..(v_rest_count - 1) loop
        v_resting := array_append(v_resting, v_participants[v_offset + 1]);
      end loop;
    elsif v_rest_count > 0 then
      for v_offset in 0..(v_rest_count - 1) loop
        v_index := (((v_round_number - 1) * v_rest_count + v_offset) % p_participant_count) + 1;
        v_resting := array_append(v_resting, v_participants[v_index]);
      end loop;
    end if;

    select coalesce(array_agg(player_id order by ordinality), array[]::text[])
    into v_active
    from unnest(v_participants) with ordinality as participant(player_id, ordinality)
    where not (player_id = any(v_resting));

    v_courts := '[]'::jsonb;
    for v_court_number in 1..(v_active_count / 4) loop
      v_courts := v_courts || jsonb_build_array(jsonb_build_object(
        'courtNumber', v_court_number,
        'playerIds', to_jsonb(v_active[((v_court_number - 1) * 4 + 1):(v_court_number * 4)])
      ));
    end loop;

    v_rounds := v_rounds || jsonb_build_array(jsonb_build_object(
      'roundNumber', v_round_number,
      'timeLabel', format('第 %s 輪', v_round_number),
      'courts', v_courts,
      'restingPlayerIds', to_jsonb(v_resting)
    ));
  end loop;

  return jsonb_build_object(
    'schemaVersion', 1,
    'algorithmVersion', 'rotation-v1',
    'generatedAt', '2026-09-08T12:00:00.000Z',
    'rules', jsonb_build_object(
      'minimumPlayers', 8,
      'maximumPlayers', 13,
      'playersPerCourt', 4,
      'roundCount', 4,
      'courtCount', v_active_count / 4,
      'restPolicy', 'rotate_each_round',
      'previousRestingPlayerReturnsNextRound', true
    ),
    'participantPlayerIds', to_jsonb(v_participants),
    'rounds', v_rounds,
    'repeatPartnerCount', 0,
    'minimumCourtVariety', 2
  );
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

insert into public.activities (id, title, status, completed_at, end_choice) values
  ('80000000-0000-0000-0000-000000000008', '8 人 runtime', 'completed', now(), 'keep'),
  ('90000000-0000-0000-0000-000000000009', '9 人 runtime', 'completed', now(), 'keep'),
  ('a0000000-0000-0000-0000-000000000010', '10 人 runtime', 'completed', now(), 'keep'),
  ('b0000000-0000-0000-0000-000000000011', '11 人 runtime', 'completed', now(), 'keep'),
  ('c0000000-0000-0000-0000-000000000012', '12 人 runtime', 'completed', now(), 'keep'),
  ('d0000000-0000-0000-0000-000000000013', '13 人 runtime', 'completed', now(), 'keep');

insert into public.players (id, name, skill_level, gender, legacy_local_id)
select
  ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid,
  '正式球友 ' || lpad(i::text, 2, '0'),
  2.5,
  case when i % 2 = 0 then '女' else '男' end,
  'runtime-real-' || lpad(i::text, 2, '0')
from generate_series(1, 13) as i;

select lives_ok(
  $$insert into public.grouping_snapshots (
    activity_id, revision, participant_player_ids, input_player_ids, resting_player_id, result
  ) values (
    'd0000000-0000-0000-0000-000000000013',
    0,
    array(select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 13) as i),
    array(select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid from generate_series(2, 13) as i),
    '00000000-0000-0000-0000-000000000001',
    '{"schemaVersion":1,"groups":[],"repeatCount":0}'::jsonb
  )$$,
  '13 participant grouping accepts 12 input plus one resting player'
);

select throws_ok(
  $$insert into public.grouping_snapshots (
    activity_id, revision, participant_player_ids, input_player_ids, resting_player_id, result, is_current
  ) values (
    'd0000000-0000-0000-0000-000000000013',
    1,
    array(select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 13) as i),
    array(select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 12) as i),
    '00000000-0000-0000-0000-000000000001',
    '{"schemaVersion":1,"groups":[],"repeatCount":0}'::jsonb,
    false
  )$$,
  '23514',
  null,
  'grouping rejects resting player inside input_player_ids'
);

select lives_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule)
    values ('80000000-0000-0000-0000-000000000008', 0, 8, pg_temp.make_rotation_schedule(8))$$,
  '8 players: 8 active, 0 resting, 2 courts, 4 rounds'
);
select lives_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule)
    values ('90000000-0000-0000-0000-000000000009', 0, 9, pg_temp.make_rotation_schedule(9))$$,
  '9 players: 8 active, 1 resting, 2 courts, 4 rounds'
);
select lives_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule)
    values ('a0000000-0000-0000-0000-000000000010', 0, 10, pg_temp.make_rotation_schedule(10))$$,
  '10 players: 8 active, 2 resting, 2 courts, 4 rounds'
);
select lives_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule)
    values ('b0000000-0000-0000-0000-000000000011', 0, 11, pg_temp.make_rotation_schedule(11))$$,
  '11 players: 8 active, 3 resting, 2 courts, 4 rounds'
);
select lives_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule)
    values ('c0000000-0000-0000-0000-000000000012', 0, 12, pg_temp.make_rotation_schedule(12))$$,
  '12 players: 12 active, 0 resting, 3 courts, 4 rounds'
);
select lives_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule)
    values ('d0000000-0000-0000-0000-000000000013', 0, 13, pg_temp.make_rotation_schedule(13))$$,
  '13 players: 12 active, 1 resting, 3 courts, four distinct resters'
);

select throws_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule, is_current)
    values ('80000000-0000-0000-0000-000000000008', 1, 8, pg_temp.make_rotation_schedule(8) - 'rules', false)$$,
  '23514',
  null,
  'missing required top-level field fails'
);
select throws_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule, is_current)
    values ('80000000-0000-0000-0000-000000000008', 2, 8, jsonb_set(pg_temp.make_rotation_schedule(8), '{rules}', 'null'::jsonb), false)$$,
  '23514',
  null,
  'required object field set to JSON null fails'
);
select throws_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule, is_current)
    values ('80000000-0000-0000-0000-000000000008', 3, 8, jsonb_set(pg_temp.make_rotation_schedule(8), '{participantPlayerIds}', 'null'::jsonb), false)$$,
  '23514',
  null,
  'participantPlayerIds JSON null fails'
);
select throws_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule, is_current)
    values ('80000000-0000-0000-0000-000000000008', 4, 8, jsonb_set(pg_temp.make_rotation_schedule(8), '{participantPlayerIds}', '"not-an-array"'::jsonb), false)$$,
  '23514',
  null,
  'array field with wrong JSON type fails'
);
select throws_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule, is_current)
    values ('80000000-0000-0000-0000-000000000008', 5, 8, jsonb_set(pg_temp.make_rotation_schedule(8), '{rounds,0,restingPlayerIds}', 'null'::jsonb), false)$$,
  '23514',
  null,
  'zero resting players must use empty array, not JSON null'
);
select throws_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule, is_current)
    values ('80000000-0000-0000-0000-000000000008', 6, 8, jsonb_set(pg_temp.make_rotation_schedule(8), '{rounds,0,courts,0,playerIds}', 'null'::jsonb), false)$$,
  '23514',
  null,
  'court playerIds JSON null fails'
);
select throws_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule, is_current)
    values ('80000000-0000-0000-0000-000000000008', 7, 8, jsonb_set(pg_temp.make_rotation_schedule(8), '{participantPlayerIds,0}', '"not-a-uuid"'::jsonb), false)$$,
  '23514',
  null,
  'invalid player UUID type/value fails'
);
select throws_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule, is_current)
    values ('d0000000-0000-0000-0000-000000000013', 1, 13, pg_temp.make_rotation_schedule(13, true), false)$$,
  '23514',
  null,
  '13 players reject the same resting player across four rounds'
);
select throws_ok(
  $$insert into public.rotation_schedules (activity_id, revision, participant_count, schedule, is_current)
    values ('80000000-0000-0000-0000-000000000008', 8, 8, jsonb_set(pg_temp.make_rotation_schedule(8), '{rounds}', (pg_temp.make_rotation_schedule(8)->'rounds') - 3), false)$$,
  '23514',
  null,
  'incomplete rounds fail'
);

reset role;
select * from finish();
rollback;
