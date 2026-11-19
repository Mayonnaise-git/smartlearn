-- SMARTLEARN: Reset professor-created academic quests for CP1, DS, DBM.
-- SAFE SCOPE: public.quests rows belonging to these three academic subjects only.
-- Adventure Mode content/progress tables are NOT referenced by this script.
-- Linked submissions/grades are deleted by the quests -> submissions ON DELETE CASCADE FK.
-- Run in Supabase SQL Editor. Entire operation rolls back if the expected 19 quests are not found.

begin;

do $$
declare
  target_count integer;
begin
  select count(*)
    into target_count
  from public.quests q
  join public.subjects s on s.id = q.subject_id
  where upper(s.code) in ('CP1', 'DS', 'DBM');

  if target_count <> 19 then
    raise exception 'Safety stop: expected exactly 19 academic quests across CP1, DS, DBM, found %; nothing was deleted.', target_count;
  end if;
end $$;

-- Delete only the 19 confirmed professor-created academic quest rows.
-- Foreign-key cascades remove their submissions and prerequisite links.
delete from public.quests q
using public.subjects s
where s.id = q.subject_id
  and upper(s.code) in ('CP1', 'DS', 'DBM');

-- Verify the target subjects now have no academic quest rows.
do $$
declare
  remaining_count integer;
begin
  select count(*)
    into remaining_count
  from public.quests q
  join public.subjects s on s.id = q.subject_id
  where upper(s.code) in ('CP1', 'DS', 'DBM');

  if remaining_count <> 0 then
    raise exception 'Cleanup verification failed: % academic quests remain.', remaining_count;
  end if;
end $$;

commit;

-- Expected result: CP1=0, DS=0, DBM=0 professor-created academic quests.
-- Student enrollments/accounts are untouched. Adventure Mode tables are untouched.
