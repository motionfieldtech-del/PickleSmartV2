-- PickleSmart MVP Supabase Schema Draft
-- REVIEW ONLY: 尚未套用至任何 Supabase 專案。
-- Exactly five application tables; auth.users is Supabase built-in.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.uuid_array_is_unique(p_values uuid[])
returns boolean
language sql
immutable
strict
security invoker
set search_path = ''
as $$
  select cardinality(p_values) = count(distinct item)
  from unnest(p_values) as item;
$$;

create or replace function public.smallint_array_is_unique(p_values smallint[])
returns boolean
language sql
immutable
strict
security invoker
set search_path = ''
as $$
  select cardinality(p_values) = count(distinct item)
  from unnest(p_values) as item;
$$;

-- 1. 正式球友資料；demoPlayers 絕對不可寫入。
create table public.players (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  skill_level numeric(2,1) not null,
  gender text not null,
  previous_group text not null default 'A',
  legacy_local_id text,
  is_active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint players_name_check check (char_length(btrim(name)) between 1 and 80),
  constraint players_skill_level_check check (skill_level > 0 and skill_level <= 9.9),
  constraint players_gender_check check (gender in ('男', '女')),
  constraint players_previous_group_check check (previous_group in ('A', 'B')),
  constraint players_no_demo_legacy_id_check check (
    legacy_local_id is null or legacy_local_id !~* '^demo-[0-9]+$'
  ),
  constraint players_soft_delete_check check (
    (is_active = true and deleted_at is null)
    or (is_active = false and deleted_at is not null)
  )
);

create unique index players_owner_legacy_local_id_uidx
  on public.players(owner_id, legacy_local_id)
  where legacy_local_id is not null;
create index players_owner_active_idx on public.players(owner_id, is_active);

create trigger players_set_updated_at
before update on public.players
for each row execute function public.set_updated_at();

-- 2. 正式活動生命週期。
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '社區晨間歡樂打',
  venue text,
  scheduled_at timestamptz not null default now(),
  status text not null default 'draft',
  roster_confirmed_at timestamptz,
  grouping_confirmed_at timestamptz,
  completed_at timestamptz,
  end_choice text,
  participant_count integer not null default 0,
  completed_round_count smallint not null default 0,
  legacy_local_id text,
  legacy_state jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_title_check check (char_length(btrim(title)) between 1 and 120),
  constraint activities_status_check check (
    status in ('draft', 'check_in', 'roster_confirmed', 'grouping_confirmed', 'in_progress', 'completed')
  ),
  constraint activities_end_choice_check check (end_choice is null or end_choice in ('keep', 'delete_new')),
  constraint activities_participant_count_check check (participant_count >= 0),
  constraint activities_completed_round_count_check check (completed_round_count between 0 and 4),
  constraint activities_completed_state_check check (
    (status = 'completed' and completed_at is not null and end_choice is not null)
    or (status <> 'completed' and completed_at is null and end_choice is null)
  ),
  constraint activities_legacy_state_check check (
    legacy_state is null or jsonb_typeof(legacy_state) = 'object'
  )
);

-- MVP 同一主持人只允許一場未結束活動。
create unique index activities_one_open_per_owner_uidx
  on public.activities(owner_id)
  where status <> 'completed';
create unique index activities_owner_legacy_local_id_uidx
  on public.activities(owner_id, legacy_local_id)
  where legacy_local_id is not null;
create index activities_owner_scheduled_idx on public.activities(owner_id, scheduled_at desc);

create trigger activities_set_updated_at
before update on public.activities
for each row execute function public.set_updated_at();

-- 3. 活動參加者：報名、報到及本次新增身分。
create table public.activity_participants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete restrict,
  source text not null,
  registration_status text not null default 'registered',
  checked_in_at timestamptz,
  previous_group text not null default 'A',
  player_snapshot jsonb not null,
  registered_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activity_participants_unique_player unique (activity_id, player_id),
  constraint activity_participants_source_check check (source in ('existing', 'new_this_activity')),
  constraint activity_participants_registration_status_check check (
    registration_status in ('registered', 'withdrawn')
  ),
  constraint activity_participants_previous_group_check check (previous_group in ('A', 'B')),
  constraint activity_participants_player_snapshot_check check (
    jsonb_typeof(player_snapshot) = 'object'
    and player_snapshot ?& array['playerId', 'name', 'skillLevel', 'gender', 'previousGroup']
  )
);

create index activity_participants_owner_activity_idx
  on public.activity_participants(owner_id, activity_id);
create index activity_participants_activity_status_idx
  on public.activity_participants(activity_id, registration_status);
create index activity_participants_player_idx
  on public.activity_participants(player_id);

create trigger activity_participants_set_updated_at
before update on public.activity_participants
for each row execute function public.set_updated_at();

-- 4. 智慧分組 JSONB 快照。
create table public.grouping_snapshots (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  revision integer not null default 0,
  algorithm_version text not null default 'grouping-v1',
  participant_player_ids uuid[] not null,
  input_player_ids uuid[] not null,
  resting_player_id uuid references public.players(id) on delete restrict,
  result jsonb not null,
  repeat_count integer not null default 0,
  is_current boolean not null default true,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint grouping_snapshots_activity_revision_unique unique (activity_id, revision),
  constraint grouping_snapshots_revision_check check (revision >= 0),
  constraint grouping_snapshots_roster_shape_check check (
    cardinality(participant_player_ids) >= 2
    and public.uuid_array_is_unique(participant_player_ids)
    and public.uuid_array_is_unique(input_player_ids)
    and input_player_ids <@ participant_player_ids
    and cardinality(input_player_ids) >= 2
    and mod(cardinality(input_player_ids), 2) = 0
    and (
      (
        mod(cardinality(participant_player_ids), 2) = 0
        and resting_player_id is null
        and cardinality(input_player_ids) = cardinality(participant_player_ids)
      )
      or
      (
        mod(cardinality(participant_player_ids), 2) = 1
        and resting_player_id is not null
        and resting_player_id = any(participant_player_ids)
        and not (resting_player_id = any(input_player_ids))
        and cardinality(input_player_ids) = cardinality(participant_player_ids) - 1
      )
    )
  ),
  constraint grouping_snapshots_repeat_count_check check (repeat_count >= 0),
  constraint grouping_snapshots_result_check check (
    jsonb_typeof(result) = 'object'
    and result ?& array['schemaVersion', 'groups', 'repeatCount']
  )
);

create unique index grouping_snapshots_one_current_uidx
  on public.grouping_snapshots(activity_id)
  where is_current = true;
create index grouping_snapshots_owner_activity_idx
  on public.grouping_snapshots(owner_id, activity_id);

create trigger grouping_snapshots_set_updated_at
before update on public.grouping_snapshots
for each row execute function public.set_updated_at();

-- 5. 8–13 人四輪輪轉 JSONB 快照。
create or replace function public.validate_picklesmart_rotation_schedule(
  p_schedule jsonb,
  p_participant_count smallint,
  p_round_count smallint
)
returns boolean
language plpgsql
immutable
strict
security invoker
set search_path = ''
as $$
declare
  v_expected_active_count integer;
  v_expected_rest_count integer;
  v_all_player_ids uuid[];
  v_active_player_ids uuid[];
  v_resting_player_ids uuid[];
  v_previous_resting_player_ids uuid[] := array[]::uuid[];
  v_all_resting_player_ids uuid[] := array[]::uuid[];
  v_round_numbers smallint[] := array[]::smallint[];
  v_court_numbers smallint[];
  v_round jsonb;
  v_court jsonb;
begin
  if p_participant_count < 8 or p_participant_count > 13 or p_round_count <> 4 then
    return false;
  end if;

  if jsonb_typeof(p_schedule) is distinct from 'object'
    or not (p_schedule ?& array[
      'schemaVersion',
      'algorithmVersion',
      'generatedAt',
      'rules',
      'participantPlayerIds',
      'rounds',
      'repeatPartnerCount',
      'minimumCourtVariety'
    ])
    or jsonb_typeof(p_schedule -> 'schemaVersion') is distinct from 'number'
    or jsonb_typeof(p_schedule -> 'algorithmVersion') is distinct from 'string'
    or jsonb_typeof(p_schedule -> 'generatedAt') is distinct from 'string'
    or jsonb_typeof(p_schedule -> 'rules') is distinct from 'object'
    or jsonb_typeof(p_schedule -> 'participantPlayerIds') is distinct from 'array'
    or jsonb_typeof(p_schedule -> 'rounds') is distinct from 'array'
    or jsonb_typeof(p_schedule -> 'repeatPartnerCount') is distinct from 'number'
    or jsonb_typeof(p_schedule -> 'minimumCourtVariety') is distinct from 'number'
    or (p_schedule ->> 'schemaVersion')::integer <> 1
    or btrim(p_schedule ->> 'algorithmVersion') = ''
    or btrim(p_schedule ->> 'generatedAt') = ''
    or (p_schedule ->> 'repeatPartnerCount')::integer < 0
    or (p_schedule ->> 'minimumCourtVariety')::integer < 0
    or jsonb_array_length(p_schedule -> 'rounds') <> p_round_count then
    return false;
  end if;

  select coalesce(array_agg(value::uuid order by ordinality), array[]::uuid[])
  into v_all_player_ids
  from jsonb_array_elements_text(p_schedule -> 'participantPlayerIds') with ordinality;

  if cardinality(v_all_player_ids) <> p_participant_count
    or array_position(v_all_player_ids, null) is not null
    or cardinality(v_all_player_ids) <> (select count(distinct item) from unnest(v_all_player_ids) as item) then
    return false;
  end if;

  v_expected_active_count := case when p_participant_count between 8 and 11 then 8 else 12 end;
  v_expected_rest_count := p_participant_count - v_expected_active_count;

  if not ((p_schedule -> 'rules') ?& array[
      'minimumPlayers',
      'maximumPlayers',
      'playersPerCourt',
      'roundCount',
      'courtCount',
      'restPolicy',
      'previousRestingPlayerReturnsNextRound'
    ])
    or jsonb_typeof(p_schedule #> '{rules,minimumPlayers}') is distinct from 'number'
    or jsonb_typeof(p_schedule #> '{rules,maximumPlayers}') is distinct from 'number'
    or jsonb_typeof(p_schedule #> '{rules,playersPerCourt}') is distinct from 'number'
    or jsonb_typeof(p_schedule #> '{rules,roundCount}') is distinct from 'number'
    or jsonb_typeof(p_schedule #> '{rules,courtCount}') is distinct from 'number'
    or jsonb_typeof(p_schedule #> '{rules,restPolicy}') is distinct from 'string'
    or jsonb_typeof(p_schedule #> '{rules,previousRestingPlayerReturnsNextRound}') is distinct from 'boolean'
    or coalesce((p_schedule #>> '{rules,minimumPlayers}')::integer, -1) <> 8
    or coalesce((p_schedule #>> '{rules,maximumPlayers}')::integer, -1) <> 13
    or coalesce((p_schedule #>> '{rules,playersPerCourt}')::integer, -1) <> 4
    or coalesce((p_schedule #>> '{rules,roundCount}')::integer, -1) <> 4
    or coalesce((p_schedule #>> '{rules,courtCount}')::integer, -1) <> v_expected_active_count / 4
    or coalesce(p_schedule #>> '{rules,restPolicy}', '') <> 'rotate_each_round'
    or coalesce((p_schedule #>> '{rules,previousRestingPlayerReturnsNextRound}')::boolean, false) is distinct from true then
    return false;
  end if;

  for v_round in select value from jsonb_array_elements(p_schedule -> 'rounds')
  loop
    if jsonb_typeof(v_round) is distinct from 'object'
      or not (v_round ?& array['roundNumber', 'timeLabel', 'courts', 'restingPlayerIds'])
      or jsonb_typeof(v_round -> 'roundNumber') is distinct from 'number'
      or jsonb_typeof(v_round -> 'timeLabel') is distinct from 'string'
      or jsonb_typeof(v_round -> 'courts') is distinct from 'array'
      or jsonb_typeof(v_round -> 'restingPlayerIds') is distinct from 'array'
      or btrim(v_round ->> 'timeLabel') = ''
      or jsonb_array_length(v_round -> 'courts') <> v_expected_active_count / 4 then
      return false;
    end if;

    v_round_numbers := array_append(v_round_numbers, (v_round ->> 'roundNumber')::smallint);
    v_active_player_ids := array[]::uuid[];
    v_court_numbers := array[]::smallint[];

    for v_court in select value from jsonb_array_elements(v_round -> 'courts')
    loop
      if jsonb_typeof(v_court) is distinct from 'object'
        or not (v_court ?& array['courtNumber', 'playerIds'])
        or jsonb_typeof(v_court -> 'courtNumber') is distinct from 'number'
        or jsonb_typeof(v_court -> 'playerIds') is distinct from 'array'
        or jsonb_array_length(v_court -> 'playerIds') <> 4 then
        return false;
      end if;

      v_court_numbers := array_append(v_court_numbers, (v_court ->> 'courtNumber')::smallint);
      v_active_player_ids := v_active_player_ids || array(
        select value::uuid
        from jsonb_array_elements_text(v_court -> 'playerIds') with ordinality
        order by ordinality
      );
    end loop;

    if (v_expected_active_count = 8 and v_court_numbers <> array[1, 2]::smallint[])
      or (v_expected_active_count = 12 and v_court_numbers <> array[1, 2, 3]::smallint[]) then
      return false;
    end if;

    select coalesce(array_agg(value::uuid order by ordinality), array[]::uuid[])
    into v_resting_player_ids
    from jsonb_array_elements_text(v_round -> 'restingPlayerIds') with ordinality;

    if cardinality(v_active_player_ids) <> v_expected_active_count
      or array_position(v_active_player_ids, null) is not null
      or cardinality(v_active_player_ids) <> (select count(distinct item) from unnest(v_active_player_ids) as item)
      or cardinality(v_resting_player_ids) <> v_expected_rest_count
      or array_position(v_resting_player_ids, null) is not null
      or cardinality(v_resting_player_ids) <> (select count(distinct item) from unnest(v_resting_player_ids) as item)
      or exists (
        select 1 from unnest(v_active_player_ids) as item
        where not (item = any(v_all_player_ids))
      )
      or exists (
        select 1 from unnest(v_resting_player_ids) as item
        where not (item = any(v_all_player_ids))
      )
      or exists (
        select 1 from unnest(v_active_player_ids) as item
        where item = any(v_resting_player_ids)
      )
      or cardinality(array(
        select distinct item from unnest(v_active_player_ids || v_resting_player_ids) as item
      )) <> p_participant_count then
      return false;
    end if;

    if cardinality(v_previous_resting_player_ids) > 0 then
      if exists (
        select 1 from unnest(v_previous_resting_player_ids) as item
        where not (item = any(v_active_player_ids))
      ) then
        return false;
      end if;

      if exists (
        select 1 from unnest(v_previous_resting_player_ids) as item
        where item = any(v_resting_player_ids)
      ) then
        return false;
      end if;
    end if;

    v_all_resting_player_ids := v_all_resting_player_ids || v_resting_player_ids;
    v_previous_resting_player_ids := v_resting_player_ids;
  end loop;

  if v_round_numbers <> array[1, 2, 3, 4]::smallint[]
    or cardinality(v_round_numbers) <> (select count(distinct item) from unnest(v_round_numbers) as item) then
    return false;
  end if;

  if p_participant_count = 13
    and cardinality(v_all_resting_player_ids) <> (
      select count(distinct item) from unnest(v_all_resting_player_ids) as item
    ) then
    return false;
  end if;

  return true;
exception
  when others then
    return false;
end;
$$;

-- 內部 Trigger／CHECK Function 不提供 API 直接呼叫。
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.uuid_array_is_unique(uuid[]) from public, anon, authenticated;
revoke all on function public.smallint_array_is_unique(smallint[]) from public, anon, authenticated;
revoke all on function public.validate_picklesmart_rotation_schedule(jsonb, smallint, smallint) from public, anon, authenticated;

-- 直接 INSERT／UPDATE 會在呼叫者權限下評估 CHECK；僅授予必要的純驗證 Function。
grant execute on function public.uuid_array_is_unique(uuid[]) to authenticated;
grant execute on function public.smallint_array_is_unique(smallint[]) to authenticated;
grant execute on function public.validate_picklesmart_rotation_schedule(jsonb, smallint, smallint) to authenticated;

create table public.rotation_schedules (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  revision integer not null default 0,
  algorithm_version text not null default 'rotation-v1',
  participant_count smallint not null,
  round_count smallint not null default 4,
  schedule jsonb not null,
  current_round_number smallint not null default 1,
  completed_round_numbers smallint[] not null default '{}',
  repeat_partner_count integer not null default 0,
  minimum_court_variety integer not null default 0,
  is_current boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rotation_schedules_activity_revision_unique unique (activity_id, revision),
  constraint rotation_schedules_revision_check check (revision >= 0),
  constraint rotation_schedules_participant_count_check check (participant_count between 8 and 13),
  constraint rotation_schedules_round_count_check check (round_count = 4),
  constraint rotation_schedules_current_round_check check (current_round_number between 1 and 4),
  constraint rotation_schedules_completed_rounds_check check (
    completed_round_numbers <@ array[1, 2, 3, 4]::smallint[]
    and public.smallint_array_is_unique(completed_round_numbers)
  ),
  constraint rotation_schedules_repeat_partner_count_check check (repeat_partner_count >= 0),
  constraint rotation_schedules_minimum_court_variety_check check (minimum_court_variety >= 0),
  constraint rotation_schedules_schedule_check check (
    public.validate_picklesmart_rotation_schedule(schedule, participant_count, round_count)
  )
);

create unique index rotation_schedules_one_current_uidx
  on public.rotation_schedules(activity_id)
  where is_current = true;
create index rotation_schedules_owner_activity_idx
  on public.rotation_schedules(owner_id, activity_id);

create trigger rotation_schedules_set_updated_at
before update on public.rotation_schedules
for each row execute function public.set_updated_at();

-- RLS：所有正式資料依 auth.uid() 與 owner_id 隔離。
alter table public.players enable row level security;
alter table public.activities enable row level security;
alter table public.activity_participants enable row level security;
alter table public.grouping_snapshots enable row level security;
alter table public.rotation_schedules enable row level security;

revoke all on table public.players from anon, authenticated;
revoke all on table public.activities from anon, authenticated;
revoke all on table public.activity_participants from anon, authenticated;
revoke all on table public.grouping_snapshots from anon, authenticated;
revoke all on table public.rotation_schedules from anon, authenticated;

grant select, insert, update on table public.players to authenticated;
grant select, insert, update on table public.activities to authenticated;
grant select, insert, update on table public.activity_participants to authenticated;
grant select, insert, update on table public.grouping_snapshots to authenticated;
grant select, insert, update on table public.rotation_schedules to authenticated;

create policy players_owner_select on public.players
for select to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id);

create policy players_owner_insert on public.players
for insert to authenticated
with check ((select auth.uid()) is not null and (select auth.uid()) = owner_id);

create policy players_owner_update on public.players
for update to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id)
with check ((select auth.uid()) is not null and (select auth.uid()) = owner_id);

create policy activities_owner_select on public.activities
for select to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id);

create policy activities_owner_insert on public.activities
for insert to authenticated
with check ((select auth.uid()) is not null and (select auth.uid()) = owner_id);

create policy activities_owner_update on public.activities
for update to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id)
with check ((select auth.uid()) is not null and (select auth.uid()) = owner_id);

create policy activity_participants_owner_select on public.activity_participants
for select to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id);

create policy activity_participants_owner_insert on public.activity_participants
for insert to authenticated
with check (
  (select auth.uid()) is not null
  and (select auth.uid()) = owner_id
  and exists (
    select 1 from public.activities a
    where a.id = activity_id and a.owner_id = (select auth.uid())
  )
  and exists (
    select 1 from public.players p
    where p.id = player_id and p.owner_id = (select auth.uid())
  )
);

create policy activity_participants_owner_update on public.activity_participants
for update to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id)
with check (
  (select auth.uid()) is not null
  and (select auth.uid()) = owner_id
  and exists (
    select 1 from public.activities a
    where a.id = activity_id and a.owner_id = (select auth.uid())
  )
  and exists (
    select 1 from public.players p
    where p.id = player_id and p.owner_id = (select auth.uid())
  )
);

create policy grouping_snapshots_owner_select on public.grouping_snapshots
for select to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id);

create policy grouping_snapshots_owner_insert on public.grouping_snapshots
for insert to authenticated
with check (
  (select auth.uid()) is not null
  and (select auth.uid()) = owner_id
  and exists (
    select 1 from public.activities a
    where a.id = activity_id and a.owner_id = (select auth.uid())
  )
);

create policy grouping_snapshots_owner_update on public.grouping_snapshots
for update to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id)
with check (
  (select auth.uid()) is not null
  and (select auth.uid()) = owner_id
  and exists (
    select 1 from public.activities a
    where a.id = activity_id and a.owner_id = (select auth.uid())
  )
);

create policy rotation_schedules_owner_select on public.rotation_schedules
for select to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id);

create policy rotation_schedules_owner_insert on public.rotation_schedules
for insert to authenticated
with check (
  (select auth.uid()) is not null
  and (select auth.uid()) = owner_id
  and exists (
    select 1 from public.activities a
    where a.id = activity_id and a.owner_id = (select auth.uid())
  )
);

create policy rotation_schedules_owner_update on public.rotation_schedules
for update to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = owner_id)
with check (
  (select auth.uid()) is not null
  and (select auth.uid()) = owner_id
  and exists (
    select 1 from public.activities a
    where a.id = activity_id and a.owner_id = (select auth.uid())
  )
);

-- 不授予 authenticated 直接 DELETE。
-- 「我要參加」使用受控 RPC，原子化建立正式球友與本場參加紀錄。
create or replace function public.add_new_player_to_activity(
  p_activity_id uuid,
  p_name text,
  p_skill_level numeric,
  p_gender text,
  p_previous_group text default 'A',
  p_legacy_local_id text default null
)
returns table (
  player_id uuid,
  participant_id uuid
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_player_id uuid;
  v_participant_id uuid;
begin
  if v_owner_id is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1
    from public.activities a
    where a.id = p_activity_id
      and a.owner_id = v_owner_id
      and a.status in ('draft', 'check_in')
  ) then
    raise exception 'Activity is not open for registration';
  end if;

  insert into public.players (
    owner_id,
    name,
    skill_level,
    gender,
    previous_group,
    legacy_local_id
  ) values (
    v_owner_id,
    btrim(p_name),
    p_skill_level,
    p_gender,
    p_previous_group,
    p_legacy_local_id
  )
  returning id into v_player_id;

  insert into public.activity_participants (
    owner_id,
    activity_id,
    player_id,
    source,
    registration_status,
    checked_in_at,
    previous_group,
    player_snapshot
  ) values (
    v_owner_id,
    p_activity_id,
    v_player_id,
    'new_this_activity',
    'registered',
    now(),
    p_previous_group,
    jsonb_build_object(
      'schemaVersion', 1,
      'playerId', v_player_id,
      'name', btrim(p_name),
      'skillLevel', p_skill_level,
      'gender', p_gender,
      'previousGroup', p_previous_group
    )
  )
  returning id into v_participant_id;

  return query select v_player_id, v_participant_id;
end;
$$;

revoke all on function public.add_new_player_to_activity(uuid, text, numeric, text, text, text) from public;
grant execute on function public.add_new_player_to_activity(uuid, text, numeric, text, text, text) to authenticated;

-- 「結束比賽」使用受控 RPC：保留歷史；delete_new 只軟刪除本場新增且未被其他活動使用的球友。
create or replace function public.complete_picklesmart_activity(
  p_activity_id uuid,
  p_end_choice text
)
returns table (
  activity_id uuid,
  end_choice text,
  soft_deleted_player_count integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_deleted_count integer := 0;
begin
  if v_owner_id is null then
    raise exception 'Authentication required';
  end if;

  if p_end_choice not in ('keep', 'delete_new') then
    raise exception 'Invalid end choice';
  end if;

  if not exists (
    select 1
    from public.activities a
    where a.id = p_activity_id
      and a.owner_id = v_owner_id
      and a.status <> 'completed'
  ) then
    raise exception 'Activity not found or already completed';
  end if;

  if p_end_choice = 'delete_new' then
    with deletion_targets as (
      select ap.player_id
      from public.activity_participants ap
      where ap.activity_id = p_activity_id
        and ap.owner_id = v_owner_id
        and ap.source = 'new_this_activity'
        and not exists (
          select 1
          from public.activity_participants other_ap
          where other_ap.player_id = ap.player_id
            and other_ap.activity_id <> p_activity_id
            and other_ap.registration_status = 'registered'
        )
    ), soft_deleted as (
      update public.players p
      set is_active = false,
          deleted_at = now()
      from deletion_targets dt
      where p.id = dt.player_id
        and p.owner_id = v_owner_id
        and p.is_active = true
      returning p.id
    )
    select count(*)::integer into v_deleted_count from soft_deleted;
  end if;

  update public.activities a
  set status = 'completed',
      completed_at = now(),
      end_choice = p_end_choice,
      participant_count = (
        select count(*)::integer
        from public.activity_participants ap
        where ap.activity_id = p_activity_id
          and ap.registration_status = 'registered'
      ),
      completed_round_count = coalesce((
        select cardinality(rs.completed_round_numbers)::smallint
        from public.rotation_schedules rs
        where rs.activity_id = p_activity_id
          and rs.is_current = true
        limit 1
      ), 0)
  where a.id = p_activity_id
    and a.owner_id = v_owner_id;

  return query
  select p_activity_id, p_end_choice, v_deleted_count;
end;
$$;

revoke all on function public.complete_picklesmart_activity(uuid, text) from public;
grant execute on function public.complete_picklesmart_activity(uuid, text) to authenticated;
