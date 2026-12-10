import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from './lib/session';

/**
 * Sends anyone without a valid login cookie to /login before the page runs.
 * This is a first gate only: pages and server actions check again
 * (requireUser / requireManager), because a proxy alone is not enough.
 */
export async function proxy(request: NextRequest) {
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (session) return NextResponse.next();

  const url = request.nextUrl.clone();
  const next = request.nextUrl.pathname + request.nextUrl.search;
  url.pathname = '/login';
  url.search = next === '/' ? '' : `?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except the login page, Next's own files and static assets.
  matcher: ['/((?!login|_next/static|_next/image|favicon.ico|.*\\.(?:css|js|png|svg|ico|woff2?)$).*)'],
};
