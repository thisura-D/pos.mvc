import { z } from 'zod';

/** Field name -> first error message. */
export type FieldErrors = Record<string, string>;

export type FormState<V = Record<string, string>> = {
  errors?: FieldErrors;
  error?: string; // page-level message
  values?: V;
};

export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string' && !key.startsWith('$')) values[key] = value;
  }
  return values;
}

export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '_form');
    errors[key] ??= issue.message;
  }
  return errors;
}

const optionalText = (max: number) =>
  z.string().trim().max(max, `At most ${max} characters`).transform((s) => s || null);

/** A non-negative decimal with at most `intDigits` before and 2 after the point. */
const decimal = (intDigits: number, required: string | null, negative: string) =>
  z.string().trim()
    .refine((s) => required === null || s !== '', required ?? '')
    .refine((s) => !s.startsWith('-'), negative)
    .refine((s) => s === '' || s.startsWith('-') || new RegExp(`^\\d{1,${intDigits}}(\\.\\d{1,2})?$`).test(s), 'Max 2 decimal places')
    .transform((s) => s || null);

const wholeNumber = (required: string, negative: string) =>
  z.string().trim()
    .refine((s) => s !== '', required)
    .refine((s) => !s.startsWith('-'), negative)
    .refine((s) => s === '' || s.startsWith('-') || /^\d{1,9}$/.test(s), 'Enter a whole number')
    .transform((s) => Number(s));

export const TITLES = ['Mr', 'Mrs', 'Ms', 'Miss', 'Dr', 'Rev'] as const;

export function customerSchema(todayIso: string) {
  return z.object({
    title: z.string().refine((t) => (TITLES as readonly string[]).includes(t), 'Pick a title'),
    name: z.string().trim().min(1, 'Name is required').max(100, 'At most 100 characters'),
    dob: z.string().trim()
      .refine((s) => s === '' || /^\d{4}-\d{2}-\d{2}$/.test(s), 'Enter a valid date')
      .refine((s) => s === '' || s < todayIso, 'Date of birth must be in the past')
      .transform((s) => s || null),
    phone: z.string().trim()
      .refine((s) => s === '' || /^\+?[0-9 ]{7,20}$/.test(s), 'Enter a valid phone number')
      .transform((s) => s || null),
    email: z.string().trim().max(120, 'At most 120 characters')
      .refine((s) => s === '' || z.email().safeParse(s).success, 'Enter a valid email')
      .transform((s) => s || null),
    salary: decimal(10, null, 'Salary cannot be negative'),
    address: optionalText(200),
    city: optionalText(60),
    province: optionalText(60),
    postalCode: optionalText(10),
  });
}
export type CustomerInput = z.infer<ReturnType<typeof customerSchema>>;

export const itemSchema = z.object({
  code: z.string().trim().min(1, 'Item code is required').max(20, 'At most 20 characters')
    .transform((s) => s.toUpperCase()),
  description: z.string().trim().min(1, 'Description is required').max(150, 'At most 150 characters'),
  packSize: optionalText(30),
  unitPrice: decimal(8, 'Unit price is required', 'Price cannot be negative').transform((s) => s as string),
  qtyOnHand: wholeNumber('Quantity is required', 'Quantity cannot be negative'),
  reorderLevel: wholeNumber('Reorder level is required', 'Reorder level cannot be negative'),
});
export type ItemInput = z.infer<typeof itemSchema>;

export const ROLES = ['MANAGER', 'CASHIER'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABELS: Record<Role, string> = { MANAGER: 'Manager', CASHIER: 'Cashier' };

const role = z.string().refine((r) => (ROLES as readonly string[]).includes(r), 'Pick a role')
  .transform((r) => r as Role);
const fullName = z.string().trim().min(1, 'Full name is required').max(100, 'At most 100 characters');
const passwordPair = {
  password: z.string().min(8, 'Password must be 8–72 characters').max(72, 'Password must be 8–72 characters'),
  confirmPassword: z.string(),
};
const passwordsMatch = (v: { password: string; confirmPassword: string }) => v.password === v.confirmPassword;
const mismatch = { message: "Passwords don't match", path: ['confirmPassword'] };

export const newUserSchema = z.object({
  username: z.string().trim().min(1, 'Username is required')
    .regex(/^[a-zA-Z0-9._-]{3,50}$/, '3–50 letters, numbers, dots, dashes or underscores'),
  fullName,
  role,
  ...passwordPair,
}).refine(passwordsMatch, mismatch);

export const editUserSchema = z.object({ fullName, role });

export const passwordSchema = z.object(passwordPair).refine(passwordsMatch, mismatch);

/** What the New Sale page sends. Only ids, quantities and discounts: prices come from the database. */
export const orderSchema = z.object({
  customerId: z.string().trim()
    .refine((s) => s === '' || /^\d{1,15}$/.test(s), 'Pick a valid customer')
    .transform((s) => (s ? Number(s) : null)),
  lines: z.array(z.object({
    itemId: z.number({ error: 'Pick an item' }).int().positive('Pick an item'),
    quantity: z.number({ error: 'Quantity is required' }).int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1').max(10000, 'Quantity is too large'),
    discountPercent: z.number({ error: 'Discount is required' })
      .min(0, 'Discount cannot be negative').max(100, 'Discount cannot exceed 100%'),
  })).min(1, 'Add at least one item to the order.').max(200, 'Too many lines on one order.'),
});
export type OrderInput = z.infer<typeof orderSchema>;
