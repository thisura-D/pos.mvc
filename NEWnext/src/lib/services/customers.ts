import { db, likePattern } from '../db';
import { BusinessError, NotFoundError } from '../errors';
import type { CustomerInput } from '../validation';
import { pageOf, type Page } from './page';

export type Customer = {
  id: number;
  title: string;
  name: string;
  dob: string | null;
  phone: string | null;
  email: string | null;
  salary: string | null;
  address: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
};

export type OrderSummary = { id: number; orderDate: string; total: string };

const COLUMNS = 'id, title, name, dob, phone, email, salary, address, city, province, postal_code';

export async function searchCustomers(q: string, page: number, size: number): Promise<Page<Customer>> {
  const sql = db();
  const query = q.trim();
  const p = likePattern(query);
  const where = query === ''
    ? sql`true`
    : sql`lower(name) like ${p} or lower(coalesce(city, '')) like ${p} or coalesce(phone, '') like ${p}`;
  const [{ count }] = await sql<{ count: number }[]>`select count(*) from customer where ${where}`;
  const rows = await sql<Customer[]>`
    select ${sql.unsafe(COLUMNS)} from customer where ${where}
    order by name, id limit ${size} offset ${page * size}`;
  return pageOf(rows, page, size, count);
}

export async function allCustomers() {
  return db()<Pick<Customer, 'id' | 'name' | 'phone'>[]>`select id, name, phone from customer order by name, id`;
}

export async function getCustomer(id: number): Promise<Customer> {
  const [row] = await db()<Customer[]>`select ${db().unsafe(COLUMNS)} from customer where id = ${id}`;
  if (!row) throw new NotFoundError(`Customer ${id} not found`);
  return row;
}

export async function recentOrdersFor(customerId: number) {
  return db()<OrderSummary[]>`
    select id, order_date, total from orders where customer_id = ${customerId}
    order by order_date desc, id desc limit 10`;
}

export async function createCustomer(c: CustomerInput): Promise<number> {
  const [{ id }] = await db()<{ id: number }[]>`
    insert into customer (title, name, dob, phone, email, salary, address, city, province, postal_code)
    values (${c.title}, ${c.name}, ${c.dob}, ${c.phone}, ${c.email}, ${c.salary},
            ${c.address}, ${c.city}, ${c.province}, ${c.postalCode})
    returning id`;
  return id;
}

export async function updateCustomer(id: number, c: CustomerInput): Promise<void> {
  const result = await db()`
    update customer set title = ${c.title}, name = ${c.name}, dob = ${c.dob}, phone = ${c.phone},
      email = ${c.email}, salary = ${c.salary}, address = ${c.address}, city = ${c.city},
      province = ${c.province}, postal_code = ${c.postalCode}
    where id = ${id}`;
  if (result.count === 0) throw new NotFoundError(`Customer ${id} not found`);
}

export async function deleteCustomer(id: number): Promise<void> {
  await db().begin(async (tx) => {
    const [c] = await tx<{ name: string }[]>`select name from customer where id = ${id} for update`;
    if (!c) throw new NotFoundError(`Customer ${id} not found`);
    const [used] = await tx`select 1 from orders where customer_id = ${id} limit 1`;
    if (used) throw new BusinessError(`${c.name} has orders on record and can't be deleted.`);
    await tx`delete from customer where id = ${id}`;
  });
}
