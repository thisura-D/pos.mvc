'use server';

import { notFound, redirect } from 'next/navigation';
import { requireManager } from '@/lib/auth';
import { BusinessError, NotFoundError } from '@/lib/errors';
import { flash } from '@/lib/flash';
import { changePassword, createUser, toggleEnabled, updateUser } from '@/lib/services/users';
import { editUserSchema, fieldErrors, formValues, newUserSchema, passwordSchema, type FormState } from '@/lib/validation';

/** Keeps typed passwords out of what's sent back to the browser. */
function withoutPasswords(values: Record<string, string>) {
  const { password: _p, confirmPassword: _c, ...rest } = values;
  return rest;
}

function failure(err: unknown, values: Record<string, string>): FormState {
  if (err instanceof NotFoundError) notFound();
  if (err instanceof BusinessError) {
    return err.field ? { errors: { [err.field]: err.message }, values } : { error: err.message, values };
  }
  throw err;
}

export async function addUser(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireManager();
  const values = formValues(formData);
  const parsed = newUserSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: withoutPasswords(values) };

  let label: string;
  try {
    const user = await createUser(parsed.data.username, parsed.data.fullName, parsed.data.role, parsed.data.password);
    label = `${user.fullName} (${user.username})`;
  } catch (err) {
    return failure(err, withoutPasswords(values));
  }
  await flash('success', `Login created for ${label}.`);
  redirect('/users');
}

export async function editUser(id: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireManager();
  const values = formValues(formData);
  const parsed = editUserSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  try {
    await updateUser(id, parsed.data.fullName, parsed.data.role, me.username);
  } catch (err) {
    return failure(err, values);
  }
  await flash('success', 'User updated.');
  redirect('/users');
}

export async function setPassword(id: number, username: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireManager();
  const parsed = passwordSchema.safeParse(formValues(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  try {
    await changePassword(id, parsed.data.password);
  } catch (err) {
    return failure(err, {});
  }
  await flash('success', `Password changed for ${username}.`);
  redirect('/users');
}

export async function toggleUser(id: number) {
  const me = await requireManager();
  try {
    const user = await toggleEnabled(id, me.username);
    await flash('success', `${user.username}${user.enabled ? ' can log in again.' : ' is disabled.'}`);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    if (!(err instanceof BusinessError)) throw err;
    await flash('error', err.message);
  }
  redirect('/users');
}
