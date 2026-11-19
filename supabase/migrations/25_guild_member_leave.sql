-- SmartLearn V9: allow ordinary members to leave global guilds.
-- Leaders cannot remove their own membership; they must delete their guild instead.
BEGIN;

DROP POLICY IF EXISTS "Guild leaders can remove members"
ON public.guild_members;

CREATE POLICY "Guild leaders can remove members"
ON public.guild_members
FOR DELETE
TO authenticated
USING (
  (
    auth.uid() = student_id
    AND NOT EXISTS (
      SELECT 1
      FROM public.guilds g
      WHERE g.id = guild_members.guild_id
        AND g.created_by = auth.uid()
    )
  )
  OR
  (
    student_id <> auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.guilds g
      WHERE g.id = guild_members.guild_id
        AND g.created_by = auth.uid()
    )
  )
);

NOTIFY pgrst, 'reload schema';
COMMIT;
