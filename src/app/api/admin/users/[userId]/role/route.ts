import { NextResponse, type NextRequest } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { UserRole } from '@/types';

const VALID_ROLES: UserRole[] = ['student', 'professor', 'admin'];

export async function PATCH(
  request: NextRequest,
  context: { params: { userId: string } }
) {
  let adminClient: ReturnType<typeof createSupabaseClient> | null = null;
  let targetUserId: string | null = null;
  let previousRole: UserRole | null = null;
  let roleWasChanged = false;

  try {
    targetUserId = context.params.userId;

    if (!targetUserId) {
      return NextResponse.json(
        { error: 'User ID is required.' },
        { status: 400 }
      );
    }

    // 1. Authenticate the requesting user using the server session.
    const supabase = createClient();
    const {
      data: { user: actor },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !actor) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      );
    }

    // 2. Authorize only from the trusted profiles table.
    const { data: actorProfile, error: actorError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', actor.id)
      .maybeSingle();

    if (actorError) {
      console.error('[AdminRoleUpdate] Actor role lookup failed:', actorError);
      return NextResponse.json(
        { error: 'Unable to verify administrator permissions.' },
        { status: 500 }
      );
    }

    if (actorProfile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Only administrators can update account roles.' },
        { status: 403 }
      );
    }

    // 3. Validate the request payload.
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { error: 'Invalid request body.' },
        { status: 400 }
      );
    }

    const requestedRole: unknown = body.role;

    if (
      typeof requestedRole !== 'string' ||
      !VALID_ROLES.includes(requestedRole as UserRole)
    ) {
      return NextResponse.json(
        { error: 'A valid role (student, professor, admin) is required.' },
        { status: 400 }
      );
    }

    const newRole = requestedRole as UserRole;

    // 4. Prevent an administrator from demoting their own active account.
    if (targetUserId === actor.id && newRole !== 'admin') {
      return NextResponse.json(
        { error: 'You cannot demote your own active Admin account.' },
        { status: 400 }
      );
    }

    // 5. Read the target account's current trusted role.
    const { data: targetProfile, error: targetError } = await supabase
      .from('profiles')
      .select('id, role')
      .eq('id', targetUserId)
      .maybeSingle();

    if (targetError) {
      console.error('[AdminRoleUpdate] Target lookup failed:', targetError);
      return NextResponse.json(
        { error: 'Unable to verify the target account.' },
        { status: 500 }
      );
    }

    if (!targetProfile) {
      return NextResponse.json(
        { error: 'Account not found.' },
        { status: 404 }
      );
    }

    previousRole = targetProfile.role as UserRole;

    if (!VALID_ROLES.includes(previousRole)) {
      return NextResponse.json(
        { error: 'The target account has an unrecognized current role. No changes were made.' },
        { status: 409 }
      );
    }

    if (previousRole === newRole) {
      return NextResponse.json({
        success: true,
        userId: targetUserId,
        role: newRole,
        unchanged: true,
      });
    }

    // 6. Fail closed if the Admin count cannot be verified.
    // Never demote the sole remaining administrator.
    if (previousRole === 'admin' && newRole !== 'admin') {
      const { count, error: adminCountError } = await supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'admin');

      if (adminCountError || count === null) {
        console.error(
          '[AdminRoleUpdate] Could not verify Admin count:',
          adminCountError
        );
        return NextResponse.json(
          { error: 'Unable to verify the number of administrators. No role changes were made.' },
          { status: 503 }
        );
      }

      if (count <= 1) {
        return NextResponse.json(
          { error: 'Cannot demote the sole remaining Administrator in the system.' },
          { status: 400 }
        );
      }
    }

    // 7. Initialize the server-only service-role client.
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'Server configuration is missing. Role update aborted.' },
        { status: 503 }
      );
    }

    adminClient = createSupabaseClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // 8. Update profiles.role. The database AFTER UPDATE trigger is
    // responsible for synchronizing public.users.role.
    const { data: updatedProfile, error: profileUpdateError } =
      await (adminClient as any)
        .from('profiles')
        .update({ role: newRole })
        .eq('id', targetUserId)
        .select('id, role')
        .maybeSingle();

    if (
      profileUpdateError ||
      !updatedProfile ||
      updatedProfile.role !== newRole
    ) {
      console.error(
        '[AdminRoleUpdate] Profile role update failed:',
        profileUpdateError
      );
      return NextResponse.json(
        { error: 'The profile role could not be updated. No success was reported.' },
        { status: 500 }
      );
    }

    roleWasChanged = true;

    // 9. Verify that the database trigger synchronized the legacy users table.
    const { data: legacyUser, error: legacyUserError } = await (adminClient as any)
      .from('users')
      .select('id, role')
      .eq('id', targetUserId)
      .maybeSingle();

    if (legacyUserError || !legacyUser || legacyUser.role !== newRole) {
      console.error(
        '[AdminRoleUpdate] Legacy role synchronization verification failed:',
        legacyUserError
      );

      // Attempt to restore the previous trusted role. The same database
      // trigger should also restore users.role. Report failure either way.
      const { error: rollbackError } = await (adminClient as any)
        .from('profiles')
        .update({ role: previousRole })
        .eq('id', targetUserId);

      if (rollbackError) {
        console.error('[AdminRoleUpdate] Role rollback failed:', rollbackError);
      } else {
        roleWasChanged = false;
      }

      return NextResponse.json(
        {
          error: 'Role synchronization could not be verified. The change was rolled back where possible; please check the account records before retrying.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      userId: targetUserId,
      role: newRole,
    });
  } catch (err) {
    console.error('[AdminRoleUpdate] Unexpected error:', err);

    // Do not attempt an automatic rollback for unrelated unexpected errors
    // unless a role update actually completed.
    if (roleWasChanged && adminClient && targetUserId && previousRole) {
      const { error: rollbackError } = await (adminClient as any)
        .from('profiles')
        .update({ role: previousRole })
        .eq('id', targetUserId);

      if (rollbackError) {
        console.error('[AdminRoleUpdate] Unexpected-error rollback failed:', rollbackError);
      }
    }

    return NextResponse.json(
      { error: 'An unexpected server error occurred while updating the account role.' },
      { status: 500 }
    );
  }
}
