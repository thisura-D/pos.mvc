import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE, SESSION_HOURS, signSession, verifySession } from './session';
import { findUserById, type AppUser } from './services/users';

/**
 * The logged-in user, or null. Looked up once per request (React cache).
 * A disabled or deleted user counts as logged out straight away.
 */
export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  const store = await cookies();
  const session = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await findUserById(session.uid);
  return user && user.enabled ? user : null;
});

/**
 * Every page and every server action calls one of these two. The proxy only
 * bounces obviously-logged-out visitors; these are the real checks.
 */
export async function requireUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

export async function requireManager(): Promise<AppUser> {
  const user = await requireUser();
  if (user.role !== 'MANAGER') redirect('/access-denied');
  return user;
}

export async function startSession(userId: number) {
  const store = await cookies();
  store.set(SESSION_COOKIE, await signSession(userId), {
    httpOnly: true, // JavaScript in the page can't read it
    secure: process.env.NODE_ENV === 'production', // HTTPS only once deployed
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
