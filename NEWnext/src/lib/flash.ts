import 'server-only';
import { cookies } from 'next/headers';

/**
 * One-off message shown after a save or delete ("Customer added."). Same idea as
 * Spring's flash attributes: the server action stores it in a short-lived cookie,
 * the layout reads it on the next render, and <Flash> shows it once.
 */
export const FLASH_COOKIE = 'pos_flash';

export type FlashMessage = { id: string; type: 'success' | 'error'; text: string };

export async function flash(type: FlashMessage['type'], text: string) {
  const message: FlashMessage = { id: crypto.randomUUID(), type, text };
  (await cookies()).set(FLASH_COOKIE, encodeURIComponent(JSON.stringify(message)), {
    path: '/', maxAge: 60, sameSite: 'lax', httpOnly: false,
  });
}

export async function readFlash(): Promise<FlashMessage | null> {
  const raw = (await cookies()).get(FLASH_COOKIE)?.value;
  if (!raw) return null;
  try {
    const m = JSON.parse(decodeURIComponent(raw));
    return typeof m?.id === 'string' && typeof m?.text === 'string' && (m.type === 'success' || m.type === 'error') ? m : null;
  } catch {
    return null;
  }
}
