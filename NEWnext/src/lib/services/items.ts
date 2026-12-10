import { db, isUniqueViolation, likePattern } from '../db';
import { BusinessError, NotFoundError } from '../errors';
import type { ItemInput } from '../validation';
import { pageOf, type Page } from './page';

export type Item = {
  id: number;
  code: string;
  description: string;
  packSize: string | null;
  unitPrice: string;
  qtyOnHand: number;
  reorderLevel: number;
};

export const isLowStock = (i: Pick<Item, 'qtyOnHand' | 'reorderLevel'>) => i.qtyOnHand <= i.reorderLevel;

const COLUMNS = 'id, code, description, pack_size, unit_price, qty_on_hand, reorder_level';

export async function searchItems(q: string, page: number, size: number): Promise<Page<Item>> {
  const sql = db();
  const query = q.trim();
  const p = likePattern(query);
  const where = query === '' ? sql`true` : sql`lower(code) like ${p} or lower(description) like ${p}`;
  const [{ count }] = await sql<{ count: number }[]>`select count(*) from item where ${where}`;
  const rows = await sql<Item[]>`
    select ${sql.unsafe(COLUMNS)} from item where ${where}
    order by code, id limit ${size} offset ${page * size}`;
  return pageOf(rows, page, size, count);
}

export async function allItems() {
  return db()<Item[]>`select ${db().unsafe(COLUMNS)} from item order by description, id`;
}

export async function lowStockItems() {
  return db()<Item[]>`
    select ${db().unsafe(COLUMNS)} from item where qty_on_hand <= reorder_level order by qty_on_hand, id`;
}

export async function getItem(id: number): Promise<Item> {
  const [row] = await db()<Item[]>`select ${db().unsafe(COLUMNS)} from item where id = ${id}`;
  if (!row) throw new NotFoundError(`Item ${id} not found`);
  return row;
}

function duplicateCode(code: string) {
  return new BusinessError(`Item code ${code} is already used`, 'code');
}

export async function createItem(i: ItemInput): Promise<number> {
  const sql = db();
  const [dupe] = await sql`select 1 from item where lower(code) = lower(${i.code})`;
  if (dupe) throw duplicateCode(i.code);
  try {
    const [{ id }] = await sql<{ id: number }[]>`
      insert into item (code, description, pack_size, unit_price, qty_on_hand, reorder_level)
      values (${i.code}, ${i.description}, ${i.packSize}, ${i.unitPrice}, ${i.qtyOnHand}, ${i.reorderLevel})
      returning id`;
    return id;
  } catch (err) {
    if (isUniqueViolation(err)) throw duplicateCode(i.code); // two people saving at once
    throw err;
  }
}

export async function updateItem(id: number, i: ItemInput): Promise<void> {
  const sql = db();
  const [dupe] = await sql`select 1 from item where lower(code) = lower(${i.code}) and id <> ${id}`;
  if (dupe) throw duplicateCode(i.code);
  try {
    const result = await sql`
      update item set code = ${i.code}, description = ${i.description}, pack_size = ${i.packSize},
        unit_price = ${i.unitPrice}, qty_on_hand = ${i.qtyOnHand}, reorder_level = ${i.reorderLevel}
      where id = ${id}`;
    if (result.count === 0) throw new NotFoundError(`Item ${id} not found`);
  } catch (err) {
    if (isUniqueViolation(err)) throw duplicateCode(i.code);
    throw err;
  }
}

export async function deleteItem(id: number): Promise<void> {
  await db().begin(async (tx) => {
    const [item] = await tx<{ description: string }[]>`select description from item where id = ${id} for update`;
    if (!item) throw new NotFoundError(`Item ${id} not found`);
    const [used] = await tx`select 1 from order_line where item_id = ${id} limit 1`;
    if (used) {
      throw new BusinessError(`${item.description} appears on past orders and can't be deleted. Set its stock to 0 instead.`);
    }
    await tx`delete from item where id = ${id}`;
  });
}
