import { describe, expect, it } from 'vitest';
import { customerSchema, fieldErrors, itemSchema, newUserSchema, orderSchema } from '@/lib/validation';

const errorsOf = (result: { success: boolean; error?: unknown }) =>
  result.success ? {} : fieldErrors(result.error as never);

const blankCustomer = { title: '', name: '', dob: '', phone: '', email: '', salary: '', address: '', city: '', province: '', postalCode: '' };

describe('customer form', () => {
  const schema = customerSchema('2026-12-10');

  it('needs a title and a name, and nothing else', () => {
    expect(errorsOf(schema.safeParse(blankCustomer))).toEqual({ title: 'Pick a title', name: 'Name is required' });
    const ok = schema.safeParse({ ...blankCustomer, title: 'Mr', name: '  Kasun  ' });
    expect(ok.success && ok.data).toMatchObject({ name: 'Kasun', dob: null, phone: null, salary: null });
  });

  it('rejects bad phone, email, salary and future birthdays', () => {
    const r = schema.safeParse({ ...blankCustomer, title: 'Mr', name: 'X', phone: 'abc', email: 'nope', salary: '-5', dob: '2030-01-01' });
    expect(errorsOf(r)).toEqual({
      phone: 'Enter a valid phone number', email: 'Enter a valid email',
      salary: 'Salary cannot be negative', dob: 'Date of birth must be in the past',
    });
  });
});

describe('item form', () => {
  it('upper-cases the code and checks numbers', () => {
    const ok = itemSchema.safeParse({ code: ' i009 ', description: 'Salt', packSize: '', unitPrice: '99.5', qtyOnHand: '3', reorderLevel: '1' });
    expect(ok.success && ok.data).toEqual({ code: 'I009', description: 'Salt', packSize: null, unitPrice: '99.5', qtyOnHand: 3, reorderLevel: 1 });
    const bad = itemSchema.safeParse({ code: '', description: '', packSize: '', unitPrice: '1.999', qtyOnHand: '-1', reorderLevel: '2.5' });
    expect(errorsOf(bad)).toEqual({
      code: 'Item code is required', description: 'Description is required', unitPrice: 'Max 2 decimal places',
      qtyOnHand: 'Quantity cannot be negative', reorderLevel: 'Enter a whole number',
    });
  });
});

describe('user form', () => {
  it('checks username, password length and that both passwords match', () => {
    const r = newUserSchema.safeParse({ username: 'a b', fullName: 'X', role: 'BOSS', password: 'short', confirmPassword: 'other' });
    expect(errorsOf(r)).toMatchObject({
      username: '3–50 letters, numbers, dots, dashes or underscores', role: 'Pick a role', password: 'Password must be 8–72 characters',
    });
    const mismatch = newUserSchema.safeParse({ username: 'amal', fullName: 'Amal', role: 'CASHIER', password: 'long-enough', confirmPassword: 'different!' });
    expect(errorsOf(mismatch)).toEqual({ confirmPassword: "Passwords don't match" });
  });
});

describe('order', () => {
  it('needs at least one line with sensible numbers', () => {
    expect(errorsOf(orderSchema.safeParse({ customerId: '', lines: [] }))).toEqual({ lines: 'Add at least one item to the order.' });
    const r = orderSchema.safeParse({ customerId: '', lines: [{ itemId: 1, quantity: 0, discountPercent: 101 }] });
    expect(r.success).toBe(false);
  });
});
