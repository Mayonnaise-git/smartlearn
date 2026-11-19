
import { NextResponse, type NextRequest } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { UserRole } from '@/types';

export async function POST(request: NextRequest) {
  let newUserId: string | null = null;
  let adminClient: ReturnType<typeof createSupabaseClient> | null = null;

  // Remove a newly created Auth account if role assignment or verification fails.
  const rollbackUser = async () => {
    if (!newUserId || !adminClient) return false;

    const { error } = await adminClient.auth.admin.deleteUser(newUserId);

    if (error) {
      console.error('[AdminUserCreate] Rollback failed:', error.message);
      return false;
    }

    return true;
  };

  try {
    // 1. Authenticate the requesting user.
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

    // 2. Verify the actor's role using the trusted profiles table.
    const { data: actorProfile, error: actorProfileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', actor.id)
      .maybeSingle();

    if (actorProfileError) {
      console.error('[AdminUserCreate] Admin verification failed:', actorProfileError);
      return NextResponse.json(
        { error: 'Unable to verify administrator permissions.' },
        { status: 500 }
      );
    }

    if (actorProfile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Only administrators can create accounts.' },
        { status: 403 }
      );
    }

    // 3. Validate the submitted information.
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { error: 'Invalid request body.' },
        { status: 400 }
      );
    }

    const { email, password, displayName, role } = body;

    const cleanEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanName =
      typeof displayName === 'string' ? displayName.trim() : '';
    const cleanPassword =
      typeof password === 'string' ? password : '';

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: 'A valid email address is required.' },
        { status: 400 }
      );
    }

    if (!cleanName || cleanName.length > 100) {
      return NextResponse.json(
        { error: 'A valid display name is required (maximum 100 characters).' },
        { status: 400 }
      );
    }

    if (cleanPassword.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    // Admin creation is allowed ONLY through this authenticated Admin API.
    if (
      role !== 'student' &&
      role !== 'professor' &&
      role !== 'admin'
    ) {
      return NextResponse.json(
        { error: 'Invalid account role.' },
        { status: 400 }
      );
    }

    const targetRole = role as UserRole;

    // 4. Initialize the server-only Supabase service-role client.
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'Server configuration is incomplete.' },
        { status: 503 }
      );
    }

    adminClient = createSupabaseClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // 5. Always create the Auth account initially as a Student.
    // The production Auth trigger only permits Student/Professor metadata.
    // We promote the account afterward through the trusted server client.
    const { data: authData, error: createError } =
      await adminClient.auth.admin.createUser({
        email: cleanEmail,
        password: cleanPassword,
        email_confirm: true,
        user_metadata: {
          display_name: cleanName,
          role: 'student',
        },
      });

    if (createError) {
      const msg = createError.message || '';

      if (
        msg.toLowerCase().includes('already') ||
        msg.toLowerCase().includes('exists')
      ) {
        return NextResponse.json(
          { error: 'An account with this email address already exists.' },
          { status: 409 }
        );
      }

      console.error('[AdminUserCreate] Auth creation failed:', msg);

      return NextResponse.json(
        { error: 'Account creation failed.' },
        { status: 400 }
      );
    }

    if (!authData?.user) {
      return NextResponse.json(
        { error: 'Supabase Auth did not return a valid user.' },
        { status: 500 }
      );
    }

    newUserId = authData.user.id;

    // 6. Assign the requested role through the server-only client.
    // The database AFTER UPDATE trigger synchronizes public.users.role.
    const { data: updatedProfile, error: profileUpdateError } =
      await (adminClient as any)
        .from('profiles')
        .update({
          email: cleanEmail,
          display_name: cleanName,
          role: targetRole,
        })
        .eq('id', newUserId)
        .select('id, role')
        .maybeSingle();

    if (
      profileUpdateError ||
      !updatedProfile ||
      updatedProfile.role !== targetRole
    ) {
      console.error(
        '[AdminUserCreate] Profile role assignment failed:',
        profileUpdateError
      );

      const rolledBack = await rollbackUser();

      return NextResponse.json(
        {
          error: rolledBack
            ? 'The requested role could not be assigned. The new account was rolled back.'
            : 'Role assignment failed and account cleanup needs administrator attention.',
        },
        { status: 500 }
      );
    }

    // 7. Verify that the database trigger synchronized public.users.
    const { data: legacyUser, error: legacyUserError } = await (adminClient as any)
      .from('users')
      .select('id, role')
      .eq('id', newUserId)
      .maybeSingle();

    if (
      legacyUserError ||
      !legacyUser ||
      legacyUser.role !== targetRole
    ) {
      console.error(
        '[AdminUserCreate] Legacy user role verification failed:',
        legacyUserError
      );

      const rolledBack = await rollbackUser();

      return NextResponse.json(
        {
          error: rolledBack
            ? 'Account role synchronization failed. The new account was rolled back.'
            : 'Role synchronization failed and account cleanup needs administrator attention.',
        },
        { status: 500 }
      );
    }

    // 8. Account and both role records have been verified.
    return NextResponse.json(
      {
        success: true,
        user: {
          id: newUserId,
          email: cleanEmail,
          role: targetRole,
          display_name: cleanName,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[AdminUserCreate] Unexpected server error:', err);

    if (newUserId && adminClient) {
      await rollbackUser();
    }

    return NextResponse.json(
      { error: 'An unexpected server error occurred.' },
      { status: 500 }
    );
  }
}
