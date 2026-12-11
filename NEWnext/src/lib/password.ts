import bcrypt from 'bcryptjs';

/**
 * Same format as the Java app's DelegatingPasswordEncoder: "{bcrypt}$2b$10$...".
 * Both apps can check each other's hashes, so one login works in both.
 */
const PREFIX = '{bcrypt}';

// Compared against when the username doesn't exist, so a wrong username
// takes as long as a wrong password and doesn't reveal which usernames exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

export async function hashPassword(raw: string): Promise<string> {
  return PREFIX + (await bcrypt.hash(raw, 10));
}

export async function verifyPassword(raw: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored) {
    await bcrypt.compare(raw, DUMMY_HASH);
    return false;
  }
  if (stored.startsWith('{') && !stored.startsWith(PREFIX)) return false; // another algorithm
  const hash = stored.startsWith(PREFIX) ? stored.slice(PREFIX.length) : stored;
  try {
    return await bcrypt.compare(raw, hash);
  } catch {
    return false;
  }
}
