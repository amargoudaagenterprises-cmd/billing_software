import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  // Check if the user has a token cookie
  const token = req.cookies.get('token')?.value;
  const { pathname } = req.nextUrl;

  // Define which routes are meant for authentication (public if logged out)
  const isAuthRoute = 
    pathname.startsWith('/login') || 
    pathname.startsWith('/forgot-password') || 
    pathname.startsWith('/verify-otp') || 
    pathname.startsWith('/reset-password');

  // If the user does NOT have a token and tries to access a protected page, kick them to login
  if (!token && !isAuthRoute) {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  // If the user DOES have a token and tries to go to login page, send them to dashboard
  if (token && isAuthRoute) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  // Otherwise, let them proceed normally
  return NextResponse.next();
}

// Configure which paths the middleware should run on
export const config = {
  // Apply middleware to all routes EXCEPT:
  // - /api (API routes handle their own auth)
  // - /_next/static (static files)
  // - /_next/image (image optimization files)
  // - /favicon.ico (favicon file)
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
