import { SignJWT, jwtVerify } from 'jose';

/**
 * The login cookie holds a signed token with the user's id. The signature
 * (HMAC with SESSION_SECRET) means nobody can forge or edit it. The user is
 * looked up in the database on every request, so disabling them takes effect
 * immediately.
 */
export const SESSION_COOKIE = 'pos_session';
export const SESSION_HOURS = 12;

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 random characters.');
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(userId: number): Promise<string> {
  return new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined): Promise<{ uid: number } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    return typeof payload.uid === 'number' ? { uid: payload.uid } : null;
  } catch {
    return null;
  }
}
