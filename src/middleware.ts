import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Static assets and API skip
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/assets') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Check if Supabase credentials are configured
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = supabaseUrl && !supabaseUrl.includes('placeholder-project');

  if (!isConfigured) {
    return NextResponse.next();
  }

  try {
    const { response, user, supabase } = await updateSession(request);

    const isAuthRoute =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/forgot-password';
    const isStudentRoute = pathname.startsWith('/student');
    const isProfessorRoute = pathname.startsWith('/professor');
    const isAdminRoute = pathname.startsWith('/admin');
    const isProtectedRoute = isStudentRoute || isProfessorRoute || isAdminRoute;

    // 1. If not logged in, forbid access to protected dashboard portals and redirect to /login
    if (!user && isProtectedRoute) {
      const loginUrl = new URL('/login', request.url);
      return NextResponse.redirect(loginUrl);
    }

    // 2. If logged in, enforce strict role-based access to portals
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      // Authorize strictly via trusted profiles.role. Never fall back to
      // user_metadata.role, which can be manipulated on public signups.
      // Missing or unrecognized profiles safely default to Student.
      const role =
        profile?.role === 'admin' || profile?.role === 'professor'
          ? profile.role
          : 'student';

      // Redirect authenticated user away from login/register to their role portal
      if (isAuthRoute) {
        return NextResponse.redirect(new URL(`/${role}`, request.url));
      }

      // Restrict portals based on user's role
      if (role === 'student' && (isProfessorRoute || isAdminRoute)) {
        return NextResponse.redirect(new URL('/student', request.url));
      }

      if (role === 'professor' && (isStudentRoute || isAdminRoute)) {
        return NextResponse.redirect(new URL('/professor', request.url));
      }

      if (role === 'admin' && (isStudentRoute || isProfessorRoute)) {
        return NextResponse.redirect(new URL('/admin', request.url));
      }
    }

    return response;
  } catch (e) {
    console.error('Middleware auth check error:', e);
    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js|map|ico|woff|woff2)$).*)',
  ],
};
