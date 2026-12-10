'use server';

import { notFound, redirect } from 'next/navigation';
import { requireManager } from '@/lib/auth';
import { BusinessError, NotFoundError } from '@/lib/errors';
import { flash } from '@/lib/flash';
import { createItem, deleteItem, updateItem } from '@/lib/services/items';
import { fieldErrors, formValues, itemSchema, type FormState } from '@/lib/validation';

/** Add (id = null) or edit an item. Managers only: this is where prices change. */
export async function saveItem(id: number | null, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireManager();
  const values = formValues(formData);
  const parsed = itemSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  try {
    if (id === null) await createItem(parsed.data);
    else await updateItem(id, parsed.data);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    if (err instanceof BusinessError) {
      return err.field ? { errors: { [err.field]: err.message }, values } : { error: err.message, values };
    }
    throw err;
  }
  await flash('success', id === null ? 'Item added.' : 'Item updated.');
  redirect('/items');
}

/** Managers only. Refused if the item is on any past order. */
export async function removeItem(id: number) {
  await requireManager();
  try {
    await deleteItem(id);
    await flash('success', 'Item deleted.');
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    if (!(err instanceof BusinessError)) throw err;
    await flash('error', err.message);
  }
  redirect('/items');
}
