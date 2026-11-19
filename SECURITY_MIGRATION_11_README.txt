SMARTLEARN SECURITY HARDENING — MIGRATION 11

Files changed:
- supabase/migrations/11_security_hardening_submissions_users_xp.sql
- src/lib/data-service.ts (updateUserRole now writes only to profiles; profiles is the authoritative role source)

IMPORTANT:
1. Make sure you have a current Supabase backup before applying any database migration.
2. Apply the SQL migration in Supabase Dashboard > SQL Editor > New query.
3. Run the complete contents of migration 11.
4. Verify RLS is enabled on submissions, users, and xp_transactions.
5. Test using separate student, professor, and admin accounts before production use.

The migration does not delete or rewrite existing records. It preserves the existing unique XP index and uses the existing grading RPC name/signature expected by the application.

Expected access after migration:
- Student: SELECT own submissions; INSERT own eligible submissions; SELECT own user and XP rows.
- Professor: SELECT submissions and user details for students who submitted to subjects they own; grade through the protected RPC.
- Admin: SELECT the relevant records and manage profiles through existing admin profile policies.
- Authenticated clients: no direct UPDATE/DELETE on submissions, users, or XP transaction rows; no direct INSERT/UPDATE/DELETE on users or XP transactions.

The grading RPC is SECURITY DEFINER because direct table writes are intentionally revoked. It checks authenticated professor role, ownership of the subject, student role, enrollment, and duplicate XP before updating records. It reads XP reward and maximum score from the quest record rather than trusting client-supplied reward values.

Do not apply older Phase 3 migration SQL over the live schema. This migration is based on the live table columns and function definition provided during the audit.
