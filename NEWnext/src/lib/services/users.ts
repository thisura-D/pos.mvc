import { db, isUniqueViolation, type Tx } from '../db';
import { BusinessError, NotFoundError } from '../errors';
import { hashPassword } from '../password';
import type { Role } from '../validation';

export type AppUser = {
  id: number;
  username: string;
  fullName: string;
  role: Role;
  enabled: boolean;
};

const COLUMNS = 'id, username, full_name, role, enabled';

export async function findUserById(id: number): Promise<AppUser | null> {
  const [row] = await db()<AppUser[]>`select ${db().unsafe(COLUMNS)} from app_user where id = ${id}`;
  return row ?? null;
}

export async function findUserForLogin(username: string) {
  const [row] = await db()<(AppUser & { passwordHash: string })[]>`
    select ${db().unsafe(COLUMNS)}, password_hash from app_user where lower(username) = lower(${username.trim()})`;
  return row ?? null;
}

export async function allUsers() {
  return db()<AppUser[]>`select ${db().unsafe(COLUMNS)} from app_user order by role, username`;
}

export async function getUser(id: number): Promise<AppUser> {
  const user = await findUserById(id);
  if (!user) throw new NotFoundError(`User ${id} not found`);
  return user;
}

export async function createUser(username: string, fullName: string, role: Role, rawPassword: string) {
  const name = username.trim().toLowerCase();
  const sql = db();
  const [taken] = await sql`select 1 from app_user where lower(username) = ${name}`;
  if (taken) throw new BusinessError(`Username ${name} is already taken`, 'username');
  try {
    const [user] = await sql<AppUser[]>`
      insert into app_user (username, full_name, password_hash, role, enabled)
      values (${name}, ${fullName.trim()}, ${await hashPassword(rawPassword)}, ${role}, true)
      returning ${sql.unsafe(COLUMNS)}`;
    return user;
  } catch (err) {
    if (isUniqueViolation(err)) throw new BusinessError(`Username ${name} is already taken`, 'username');
    throw err;
  }
}

/**
 * Locks every active manager row, so two managers demoting each other at the
 * same moment can't leave the shop with none.
 */
async function requireAnotherActiveManager(tx: Tx, user: AppUser) {
  const managers = await tx`select id from app_user where role = 'MANAGER' and enabled for update`;
  if (user.enabled && managers.length <= 1) {
    throw new BusinessError('There must always be at least one active manager.');
  }
}

export async function updateUser(id: number, fullName: string, role: Role, currentUsername: string) {
  await db().begin(async (tx) => {
    const [user] = await tx<AppUser[]>`select ${tx.unsafe(COLUMNS)} from app_user where id = ${id} for update`;
    if (!user) throw new NotFoundError(`User ${id} not found`);
    if (user.role === 'MANAGER' && role !== 'MANAGER') {
      if (user.username === currentUsername) {
        throw new BusinessError("You can't remove your own manager role.", 'role');
      }
      await requireAnotherActiveManager(tx, user);
    }
    await tx`update app_user set full_name = ${fullName.trim()}, role = ${role} where id = ${id}`;
  });
}

export async function changePassword(id: number, rawPassword: string) {
  const hash = await hashPassword(rawPassword);
  const result = await db()`update app_user set password_hash = ${hash} where id = ${id}`;
  if (result.count === 0) throw new NotFoundError(`User ${id} not found`);
}

export async function toggleEnabled(id: number, currentUsername: string): Promise<AppUser> {
  return db().begin(async (tx) => {
    const [user] = await tx<AppUser[]>`select ${tx.unsafe(COLUMNS)} from app_user where id = ${id} for update`;
    if (!user) throw new NotFoundError(`User ${id} not found`);
    if (user.enabled) {
      if (user.username === currentUsername) throw new BusinessError("You can't disable your own account.");
      if (user.role === 'MANAGER') await requireAnotherActiveManager(tx, user);
    }
    const [updated] = await tx<AppUser[]>`
      update app_user set enabled = ${!user.enabled} where id = ${id} returning ${tx.unsafe(COLUMNS)}`;
    return updated;
  });
}
