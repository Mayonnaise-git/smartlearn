# Apply Migration 12 Before Testing Optional Activities

1. Open Supabase Dashboard for the SmartLearn project.
2. Open SQL Editor.
3. Open `supabase/migrations/12_enrollment_free_core_subjects.sql` from this source folder.
4. Copy the complete SQL contents into a new SQL Editor query.
5. Review that this is the intended SmartLearn project, then run the migration once.
6. Refresh the Student and Professor portals.

This migration does not delete enrollment records. It makes the three predefined core subjects available without enrollment and permits optional professor-created activities under CP1, DS, and DBM. Keep the previous project backup.
