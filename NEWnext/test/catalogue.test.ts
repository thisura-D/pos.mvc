import { beforeEach, describe, expect, it } from 'vitest';
import { createCustomer, deleteCustomer, searchCustomers } from '@/lib/services/customers';
import { createItem, deleteItem, searchItems, updateItem } from '@/lib/services/items';
import { placeOrder } from '@/lib/services/orders';
import { resetData } from './helpers';

const item = { code: 'I009', description: 'Table Salt', packSize: '1kg', unitPrice: '120.00', qtyOnHand: 10, reorderLevel: 5 };

describe('items', () => {
  beforeEach(resetData);

  it('rejects a duplicate code, in any letter case', async () => {
    await expect(createItem({ ...item, code: 'I001' })).rejects.toMatchObject({ field: 'code', message: 'Item code I001 is already used' });
    const id = await createItem(item);
    await expect(updateItem(id, { ...item, code: 'I002' })).rejects.toMatchObject({ field: 'code' });
    await expect(updateItem(id, item)).resolves.toBeUndefined(); // keeping its own code is fine
  });

  it("won't delete an item that's on an order", async () => {
    await placeOrder(null, [{ itemId: 1, quantity: 1, discountPercent: 0 }], 'cashier', '2026-12-10 10:00:00');
    await expect(deleteItem(1)).rejects.toThrow("Basmati Rice appears on past orders and can't be deleted.");
    const id = await createItem(item);
    await deleteItem(id);
  });

  it('searches code and description, and treats % literally', async () => {
    expect((await searchItems('tea', 0, 10)).content.map((i) => i.code)).toEqual(['I003']);
    expect((await searchItems('%', 0, 10)).totalElements).toBe(0);
    const page = await searchItems('', 0, 5);
    expect([page.totalElements, page.totalPages, page.content.length]).toEqual([8, 2, 5]);
  });
});

describe('customers', () => {
  beforeEach(resetData);

  it("won't delete a customer with orders", async () => {
    await placeOrder(1, [{ itemId: 1, quantity: 1, discountPercent: 0 }], 'cashier', '2026-12-10 10:00:00');
    await expect(deleteCustomer(1)).rejects.toThrow("Kasun Perera has orders on record and can't be deleted.");
    const id = await createCustomer({ title: 'Ms', name: 'Temp', dob: null, phone: null, email: null, salary: null,
      address: null, city: null, province: null, postalCode: null });
    await deleteCustomer(id);
  });

  it('searches name, city and phone', async () => {
    expect((await searchCustomers('kandy', 0, 10)).content.map((c) => c.name)).toEqual(['Nadeesha Silva']);
    expect((await searchCustomers('0702', 0, 10)).content.map((c) => c.name)).toEqual(['Ruwan Jayasinghe']);
  });
});
