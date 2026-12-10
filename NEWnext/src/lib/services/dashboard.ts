import { db } from '../db';
import { lowStockItems } from './items';
import { recentOrders } from './orders';

export async function dashboardSummary(range: { startOfDay: string; startOfTomorrow: string; startOfMonth: string }) {
  const sql = db();
  const [[totals], lowStock, recent] = await Promise.all([
    sql<{ salesToday: string; ordersToday: number; salesThisMonth: string; customerCount: number; itemCount: number }[]>`
      select
        (select coalesce(sum(total), 0) from orders
           where order_date >= ${range.startOfDay} and order_date < ${range.startOfTomorrow}) as sales_today,
        (select count(*) from orders
           where order_date >= ${range.startOfDay} and order_date < ${range.startOfTomorrow}) as orders_today,
        (select coalesce(sum(total), 0) from orders
           where order_date >= ${range.startOfMonth} and order_date < ${range.startOfTomorrow}) as sales_this_month,
        (select count(*) from customer) as customer_count,
        (select count(*) from item) as item_count`,
    lowStockItems(),
    recentOrders(5),
  ]);
  return { ...totals, lowStock, recentOrders: recent };
}
