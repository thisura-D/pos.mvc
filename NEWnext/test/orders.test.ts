import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { BusinessError } from '@/lib/errors';
import { getOrder, placeOrder, searchOrders } from '@/lib/services/orders';
import { resetData, stockOf } from './helpers';

const NOW = '2026-12-10 09:30:00';

describe('placing an order', () => {
  beforeEach(resetData);

  it('prices lines from the database, saves totals and takes the stock out', async () => {
    // Basmati Rice 2450 × 2 at 10%, Laundry Soap 145 × 3
    const id = await placeOrder(1, [
      { itemId: 1, quantity: 2, discountPercent: 10 },
      { itemId: 8, quantity: 3, discountPercent: 0 },
    ], 'cashier', NOW);

    const order = await getOrder(id);
    expect(order).toMatchObject({
      customerName: 'Kasun Perera', servedBy: 'cashier', orderDate: NOW,
      subtotal: '5335.00', discountTotal: '490.00', total: '4845.00',
    });
    expect(order.lines.map((l) => [l.itemCode, l.unitPrice, l.quantity, l.discountPercent, l.lineTotal])).toEqual([
      ['I001', '2450.00', 2, '10.00', '4410.00'],
      ['I008', '145.00', 3, '0.00', '435.00'],
    ]);
    expect(await stockOf(1)).toBe(38);
    expect(await stockOf(8)).toBe(97);
  });

  it('keeps the old price on the receipt after the price changes', async () => {
    const id = await placeOrder(null, [{ itemId: 3, quantity: 1, discountPercent: 0 }], 'cashier', NOW);
    await db()`update item set unit_price = 999 where id = 3`;
    expect((await getOrder(id)).lines[0].unitPrice).toBe('650.00');
  });

  it('refuses more than is in stock and changes nothing', async () => {
    // White Sugar has 8
    await expect(placeOrder(null, [{ itemId: 4, quantity: 9, discountPercent: 0 }], 'cashier', NOW))
      .rejects.toThrow('Not enough stock for White Sugar: asked for 9, only 8 left.');
    expect(await stockOf(4)).toBe(8);
    const [{ count }] = await db()`select count(*) from orders`;
    expect(count).toBe(0);
  });

  it('adds up the same item on two lines before checking stock', async () => {
    await expect(placeOrder(null, [
      { itemId: 7, quantity: 3, discountPercent: 0 },
      { itemId: 7, quantity: 3, discountPercent: 0 }, // Wheat Flour has only 5
    ], 'cashier', NOW)).rejects.toThrow('asked for 6, only 5 left');
    expect(await stockOf(7)).toBe(5);
  });

  it('rolls back everything if any line fails', async () => {
    await expect(placeOrder(null, [
      { itemId: 1, quantity: 1, discountPercent: 0 },
      { itemId: 999, quantity: 1, discountPercent: 0 },
    ], 'cashier', NOW)).rejects.toBeInstanceOf(BusinessError);
    expect(await stockOf(1)).toBe(40);
  });

  it('rejects a customer that no longer exists', async () => {
    await expect(placeOrder(999, [{ itemId: 1, quantity: 1, discountPercent: 0 }], 'cashier', NOW))
      .rejects.toThrow('Customer no longer exists.');
  });

  it('never sells the same last units twice when two tills check out at once', async () => {
    // 5 bags of flour; two simultaneous orders for 3 each. Exactly one may win.
    const results = await Promise.allSettled([
      placeOrder(null, [{ itemId: 7, quantity: 3, discountPercent: 0 }], 'till-1', NOW),
      placeOrder(null, [{ itemId: 7, quantity: 3, discountPercent: 0 }], 'till-2', NOW),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await stockOf(7)).toBe(2);
  });

  it('finds orders by number or customer name', async () => {
    const id = await placeOrder(2, [{ itemId: 1, quantity: 1, discountPercent: 0 }], 'cashier', NOW);
    await placeOrder(null, [{ itemId: 1, quantity: 1, discountPercent: 0 }], 'cashier', NOW);
    expect((await searchOrders(`ORD-${String(id).padStart(6, '0')}`, 0, 10)).totalElements).toBe(1);
    expect((await searchOrders('nadee', 0, 10)).content[0].customerName).toBe('Nadeesha Silva');
    expect((await searchOrders('', 0, 10)).totalElements).toBe(2);
  });
});
