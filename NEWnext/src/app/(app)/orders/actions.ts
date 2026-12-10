'use server';

import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { BusinessError } from '@/lib/errors';
import { localNow } from '@/lib/format';
import { placeOrder } from '@/lib/services/orders';
import { orderSchema } from '@/lib/validation';

export type SaleState = { error?: string };

/**
 * The browser sends only item ids, quantities and discounts. Prices and stock
 * are read again inside the database transaction, so editing the page in the
 * browser can't change what anything costs.
 */
export async function submitSale(_prev: SaleState, formData: FormData): Promise<SaleState> {
  const user = await requireUser();

  let lines: unknown;
  try {
    lines = JSON.parse(String(formData.get('lines') ?? '[]'));
  } catch {
    return { error: 'The cart could not be read. Please try again.' };
  }
  const parsed = orderSchema.safeParse({ customerId: String(formData.get('customerId') ?? ''), lines });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let orderId: number;
  try {
    orderId = await placeOrder(parsed.data.customerId, parsed.data.lines, user.username, localNow());
  } catch (err) {
    if (err instanceof BusinessError) return { error: err.message };
    throw err;
  }
  redirect(`/orders/${orderId}?placed=1`);
}
