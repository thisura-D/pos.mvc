import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/password';
import { signSession, verifySession } from '@/lib/session';
import { createUser, findUserForLogin, toggleEnabled, updateUser } from '@/lib/services/users';
import { resetData } from './helpers';

// Made by the Java app's own encoder (Spring Security DelegatingPasswordEncoder) for "java-made-pass".
const JAVA_HASH = '{bcrypt}$2a$10$R3pIQCznmKPGa1cbuCgDWuKA51RFpIlQfCYhakOOv8l6bSp0GgvEu';

describe('passwords shared with the Java app', () => {
  it('accepts a hash made by Spring Security', async () => {
    expect(await verifyPassword('java-made-pass', JAVA_HASH)).toBe(true);
    expect(await verifyPassword('wrong', JAVA_HASH)).toBe(false);
  });

  it('writes hashes in the same {bcrypt} format', async () => {
    const hash = await hashPassword('secret-123');
    expect(hash).toMatch(/^\{bcrypt\}\$2[aby]\$10\$/);
    expect(await verifyPassword('secret-123', hash)).toBe(true);
  });

  it('rejects other algorithms and missing users', async () => {
    expect(await verifyPassword('x', '{noop}x')).toBe(false);
    expect(await verifyPassword('x', null)).toBe(false);
  });
});

describe('sessions', () => {
  it('only trusts tokens signed with our secret', async () => {
    const token = await signSession(7);
    expect(await verifySession(token)).toEqual({ uid: 7 });
    const [h, p, s] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ uid: 1, iat: 1, exp: 9999999999 })).toString('base64url');
    expect(await verifySession(`${h}.${forged}.${s}`)).toBeNull();
    expect(await verifySession('garbage')).toBeNull();
  });
});

describe('user rules', () => {
  beforeEach(resetData);

  it('stores usernames lower-case and refuses duplicates', async () => {
    const u = await createUser('Amal', 'Amal P', 'CASHIER', 'password-1');
    expect(u.username).toBe('amal');
    await expect(createUser('AMAL', 'Other', 'CASHIER', 'password-1')).rejects.toMatchObject({ field: 'username' });
    expect(await findUserForLogin('  AMAL ')).toMatchObject({ id: u.id });
  });

  it('always keeps one active manager', async () => {
    const boss = await createUser('boss', 'Boss', 'MANAGER', 'password-1');
    const cash = await createUser('cash', 'Cash', 'CASHIER', 'password-1');
    await expect(toggleEnabled(boss.id, 'cash')).rejects.toThrow('There must always be at least one active manager.');
    await expect(updateUser(boss.id, 'Boss', 'CASHIER', 'someone-else')).rejects.toThrow('at least one active manager');
    await expect(updateUser(boss.id, 'Boss', 'CASHIER', 'boss')).rejects.toThrow("You can't remove your own manager role.");
    await expect(toggleEnabled(boss.id, 'boss')).rejects.toThrow("You can't disable your own account.");
    expect((await toggleEnabled(cash.id, 'boss')).enabled).toBe(false);
    expect((await toggleEnabled(cash.id, 'boss')).enabled).toBe(true);
  });

  it('allows demoting a manager when another one is active', async () => {
    const a = await createUser('boss-a', 'A', 'MANAGER', 'password-1');
    await createUser('boss-b', 'B', 'MANAGER', 'password-1');
    await updateUser(a.id, 'A', 'CASHIER', 'boss-b');
    const [row] = await db()`select role from app_user where id = ${a.id}`;
    expect(row.role).toBe('CASHIER');
  });
});
