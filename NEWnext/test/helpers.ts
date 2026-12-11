import { db } from '@/lib/db';

/** Puts the data back to the seed state (8 items, 4 customers, no orders, no users). */
export async function resetData() {
  const sql = db();
  await sql`truncate order_line, orders, app_user restart identity cascade`;
  await sql`delete from customer where id > 4`;
  await sql`delete from item where id > 8`;
  await sql`
    update item set qty_on_hand = v.qty, unit_price = v.price
    from (values (1, 40, 2450.00), (2, 25, 1180.00), (3, 60, 650.00), (4, 8, 310.00),
                 (5, 30, 890.00), (6, 50, 420.00), (7, 5, 240.00), (8, 100, 145.00)) as v(id, qty, price)
    where item.id = v.id`;
}

export async function stockOf(itemId: number): Promise<number> {
  const [row] = await db()<{ qtyOnHand: number }[]>`select qty_on_hand from item where id = ${itemId}`;
  return row.qtyOnHand;
}
