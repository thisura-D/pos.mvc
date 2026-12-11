'use server';

import { notFound, redirect } from 'next/navigation';
import { requireManager, requireUser } from '@/lib/auth';
import { BusinessError, NotFoundError } from '@/lib/errors';
import { flash } from '@/lib/flash';
import { localNow } from '@/lib/format';
import { createCustomer, deleteCustomer, updateCustomer } from '@/lib/services/customers';
import { customerSchema, fieldErrors, formValues, type FormState } from '@/lib/validation';

/** Add (id = null) or edit a customer. Cashiers can do both. */
export async function saveCustomer(id: number | null, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = formValues(formData);
  const parsed = customerSchema(localNow().slice(0, 10)).safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  let savedId: number;
  try {
    if (id === null) {
      savedId = await createCustomer(parsed.data);
    } else {
      await updateCustomer(id, parsed.data);
      savedId = id;
    }
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    if (err instanceof BusinessError) return { error: err.message, values };
    throw err;
  }
  await flash('success', id === null ? `Customer ${parsed.data.name} added.` : 'Customer updated.');
  redirect(`/customers/${savedId}`);
}

/** Managers only. Refused if the customer has orders. */
export async function removeCustomer(id: number) {
  await requireManager();
  try {
    await deleteCustomer(id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    if (err instanceof BusinessError) {
      await flash('error', err.message);
      redirect(`/customers/${id}`);
    }
    throw err;
  }
  await flash('success', 'Customer deleted.');
  redirect('/customers');
}
