import { NextResponse, type NextRequest } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

export async function DELETE(_request: NextRequest, context: { params: { userId: string } }) {
  try {
    const targetUserId = context.params.userId;
    if (!targetUserId) return NextResponse.json({ error: 'A user ID is required.' }, { status: 400 });

    const supabase = createClient();
    const { data: { user: actor }, error: authError } = await supabase.auth.getUser();
    if (authError || !actor) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

    const { data: actorProfile, error: actorError } = await supabase
      .from('profiles').select('role').eq('id', actor.id).maybeSingle();
    if (actorError || actorProfile?.role !== 'admin') {
      return NextResponse.json({ error: 'Only an administrator can delete accounts.' }, { status: 403 });
    }
    if (targetUserId === actor.id) {
      return NextResponse.json({ error: 'You cannot delete your own active Admin account.' }, { status: 400 });
    }

    const { data: targetProfile, error: targetError } = await supabase
      .from('profiles').select('id,role').eq('id', targetUserId).maybeSingle();
    if (targetError || !targetProfile) return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    if (targetProfile.role === 'admin') {
      return NextResponse.json({ error: 'Admin accounts cannot be deleted from this screen.' }, { status: 400 });
    }
    if (targetProfile.role !== 'student' && targetProfile.role !== 'professor') {
      return NextResponse.json({ error: 'Only Student and Professor accounts can be deleted.' }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceRoleKey) {
      return NextResponse.json({ error: 'Server configuration is missing SUPABASE_SERVICE_ROLE_KEY. No account was deleted.' }, { status: 503 });
    }

    const adminClient = createSupabaseClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(targetUserId);
    if (deleteError) return NextResponse.json({ error: `Supabase could not delete the Auth account: ${deleteError.message}` }, { status: 400 });

    return NextResponse.json({ success: true, deletedUserId: targetUserId });
  } catch (error) {
    console.error('Admin account deletion failed:', error);
    return NextResponse.json({ error: 'Unexpected server error while deleting the account.' }, { status: 500 });
  }
}
