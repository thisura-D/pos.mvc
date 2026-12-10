'use server';

import { redirect } from 'next/navigation';
import { endSession, startSession } from '@/lib/auth';
import { verifyPassword } from '@/lib/password';
import { findUserForLogin } from '@/lib/services/users';

export type LoginState = { error?: string; username?: string };

/** Only same-site paths like "/items?page=2"; never "//evil.com" or "https://...". */
function safeNext(value: unknown): string {
  if (typeof value !== 'string') return '/';
  return value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : '/';
}

export async function login(next: string, _prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get('username') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  const user = username && password ? await findUserForLogin(username) : null;
  const ok = await verifyPassword(password, user?.passwordHash); // runs even when the user doesn't exist
  if (!user || !ok || !user.enabled) {
    return { error: 'Wrong username or password, or the account is disabled.', username };
  }

  await startSession(user.id);
  redirect(safeNext(next));
}

export async function logout() {
  await endSession();
  redirect('/login?logout=1');
}
