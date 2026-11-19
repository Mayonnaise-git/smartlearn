-- Persist each student's single public profile showcase item.
-- Existing profile RLS restricts updates to the authenticated user's own row.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS equipped_reward_type TEXT,
  ADD COLUMN IF NOT EXISTS equipped_reward_id TEXT;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_equipped_reward_type_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_equipped_reward_type_check
  CHECK (equipped_reward_type IS NULL OR equipped_reward_type IN ('badge', 'relic', 'level'));
