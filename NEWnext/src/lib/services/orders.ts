import { db, likePattern } from '../db';
import { BusinessError, NotFoundError } from '../errors';
import { fromCents, lineAmounts, normalizePercent } from '../money';
import { pageOf, type Page } from './page';

export type OrderRow = {
  id: number;
  orderDate: string;
  customerId: number | null;
  customerName: string | null;
  subtotal: string;
  discountTotal: string;
  total: string;
  servedBy: string | null;
};

export type OrderLine = {
  id: number;
  itemCode: string;
  itemDescription: string;
  unitPrice: string;
  quantity: number;
  discountPercent: string;
  lineTotal: string;
};

export type OrderWithLines = OrderRow & { lines: OrderLine[] };

export type LineRequest = { itemId: number; quantity: number; discountPercent: number };

const SELECT_ORDER = `
  select o.id, o.order_date, o.customer_id, c.name as customer_name,
         o.subtotal, o.discount_total, o.total, o.served_by
  from orders o left join customer c on c.id = o.customer_id`;

/** "ORD-000012", "ord-12" or "12" -> 12 */
export function parseOrderId(q: string): number | null {
  const digits = q.toUpperCase().replace('ORD-', '');
  return /^\d{1,15}$/.test(digits) ? Number(digits) : null;
}

export async function searchOrders(q: string, page: number, size: number): Promise<Page<OrderRow>> {
  const sql = db();
  const query = q.trim();
  const id = parseOrderId(query);
  const where = query === ''
    ? sql`true`
    : sql`(o.id = ${id ?? -1} or lower(c.name) like ${likePattern(query)})`;
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*) from orders o left join customer c on c.id = o.customer_id where ${where}`;
  const rows = await sql<OrderRow[]>`
    ${sql.unsafe(SELECT_ORDER)} where ${where}
    order by o.order_date desc, o.id desc limit ${size} offset ${page * size}`;
  return pageOf(rows, page, size, count);
}

export async function recentOrders(limit = 5) {
  return db()<OrderRow[]>`${db().unsafe(SELECT_ORDER)} order by o.order_date desc, o.id desc limit ${limit}`;
}

export async function getOrder(id: number): Promise<OrderWithLines> {
  const sql = db();
  const [order] = await sql<OrderRow[]>`${sql.unsafe(SELECT_ORDER)} where o.id = ${id}`;
  if (!order) throw new NotFoundError(`Order ${id} not found`);
  const lines = await sql<OrderLine[]>`
    select id, item_code, item_description, unit_price, quantity, discount_percent, line_total
    from order_line where order_id = ${id} order by id`;
  return { ...order, lines };
}

/**
 * Saves the order and takes the stock out in one transaction:
 * either everything is saved or nothing is.
 *
 * The items are locked (SELECT ... FOR UPDATE) so two tills selling the
 * last bag of sugar at the same moment can't both succeed.
 */
export async function placeOrder(
  customerId: number | null,
  lines: LineRequest[],
  servedBy: string,
  orderDate: string,
): Promise<number> {
  if (lines.length === 0) throw new BusinessError('Add at least one item to the order.');

  return db().begin(async (tx) => {
    if (customerId !== null) {
      const [customer] = await tx`select 1 from customer where id = ${customerId}`;
      if (!customer) throw new BusinessError('Customer no longer exists.', 'customerId');
    }

    const qtyPerItem = new Map<number, number>();
    for (const line of lines) qtyPerItem.set(line.itemId, (qtyPerItem.get(line.itemId) ?? 0) + line.quantity);

    const ids = [...qtyPerItem.keys()].sort((a, b) => a - b); // fixed order avoids deadlocks
    const locked = await tx<{ id: number; code: string; description: string; unitPrice: string; qtyOnHand: number }[]>`
      select id, code, description, unit_price, qty_on_hand from item
      where id in ${tx(ids)} order by id for update`;
    const items = new Map(locked.map((i) => [i.id, i]));

    for (const [itemId, qty] of qtyPerItem) {
      const item = items.get(itemId);
      if (!item) throw new BusinessError('An item on this order no longer exists.');
      if (qty > item.qtyOnHand) {
        throw new BusinessError(
          `Not enough stock for ${item.description}: asked for ${qty}, only ${item.qtyOnHand} left.`);
      }
    }

    let subtotal = 0n, discountTotal = 0n, total = 0n;
    const priced = lines.map((line) => {
      const item = items.get(line.itemId)!;
      const percent = normalizePercent(line.discountPercent.toFixed(6));
      const amounts = lineAmounts(item.unitPrice, line.quantity, percent);
      subtotal += amounts.gross;
      discountTotal += amounts.discount;
      total += amounts.total;
      return { item, line, percent, lineTotal: fromCents(amounts.total) };
    });

    const [{ id: orderId }] = await tx<{ id: number }[]>`
      insert into orders (order_date, customer_id, subtotal, discount_total, total, served_by)
      values (${orderDate}, ${customerId}, ${fromCents(subtotal)}, ${fromCents(discountTotal)},
              ${fromCents(total)}, ${servedBy})
      returning id`;

    for (const p of priced) {
      await tx`
        insert into order_line (order_id, item_id, item_code, item_description, unit_price,
                                quantity, discount_percent, line_total)
        values (${orderId}, ${p.item.id}, ${p.item.code}, ${p.item.description}, ${p.item.unitPrice},
                ${p.line.quantity}, ${p.percent}, ${p.lineTotal})`;
    }
    for (const [itemId, qty] of qtyPerItem) {
      await tx`update item set qty_on_hand = qty_on_hand - ${qty} where id = ${itemId}`;
    }
    return orderId;
  });
}
