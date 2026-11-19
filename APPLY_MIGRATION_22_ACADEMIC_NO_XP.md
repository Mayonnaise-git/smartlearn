# Apply Migration 22 — Academic grading without Adventure XP

1. Open the Supabase project used by this SmartLearn installation.
2. Open **SQL Editor**.
3. Open `supabase/migrations/22_academic_grading_without_adventure_xp.sql` from this source folder.
4. Copy the complete SQL file into a new SQL Editor query.
5. Run it once and confirm Supabase reports **Success**.
6. Do not rerun older migrations and do not delete existing XP records.

This migration preserves professor-only grading and submission score/feedback updates. It changes the grading RPC so professor-created academic work does not add XP to student profiles, guilds, or XP transaction history. Existing historical XP records are intentionally not reversed or deleted.

Adventure Mode mechanics and `student_realm_progress` are not changed by this migration.
