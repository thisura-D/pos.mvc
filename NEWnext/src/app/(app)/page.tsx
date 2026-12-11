import Link from 'next/link';
import RowLink from '@/components/RowLink';
import { EmptyState, PageHead } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { dayRanges, dateTime, money, orderNumber } from '@/lib/format';
import { dashboardSummary } from '@/lib/services/dashboard';

export const metadata = { title: 'Dashboard' };

export default async function Dashboard() {
  const user = await requireUser();
  const s = await dashboardSummary(dayRanges());
  const isManager = user.role === 'MANAGER';

  return (
    <>
      <PageHead title="Dashboard" subtitle="How the shop is doing today.">
        <Link href="/orders/new" className="btn btn-primary"><i className="bi bi-plus-lg me-1"></i> New sale</Link>
      </PageHead>

      <div className="row g-3 mb-4">
        <Stat icon="bi-cash-stack" label="Sales today" value={money(s.salesToday)} money />
        <Stat icon="bi-receipt" tone="gold" label="Orders today" value={String(s.ordersToday)} />
        <Stat icon="bi-calendar3" tone="ink" label="This month" value={money(s.salesThisMonth)} money />
        <Stat icon="bi-people" tone="ink" label="Customers · Items" value={`${s.customerCount} · ${s.itemCount}`} />
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="panel">
            <div className="panel-head">
              <h2>Recent orders</h2>
              <Link href="/orders" className="small">View all</Link>
            </div>
            {s.recentOrders.length === 0 ? (
              <EmptyState icon="bi-receipt" message="No orders yet. Ring up your first sale." />
            ) : (
              <div className="table-responsive">
                <table className="table text-nowrap">
                  <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th className="text-end">Total</th></tr></thead>
                  <tbody>
                    {s.recentOrders.map((o) => (
                      <RowLink key={o.id} href={`/orders/${o.id}`}>
                        <td className="code">{orderNumber(o.id)}</td>
                        <td>{o.customerName ?? <span className="badge badge-walkin">Walk-in</span>}</td>
                        <td className="text-muted">{dateTime(o.orderDate)}</td>
                        <td className="text-end money fw-semibold">{money(o.total)}</td>
                      </RowLink>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        <div className="col-lg-5">
          <div className="panel">
            <div className="panel-head">
              <h2>Low stock</h2>
              {s.lowStock.length > 0 && <span className="badge badge-low">{s.lowStock.length}</span>}
            </div>
            {s.lowStock.length === 0 ? (
              <EmptyState icon="bi-check2-circle" message="All items are above their reorder level." />
            ) : (
              <table className="table">
                <thead><tr><th>Item</th><th className="text-end">On hand</th><th className="text-end">Reorder at</th></tr></thead>
                <tbody>
                  {s.lowStock.map((i) => (
                    <RowLink key={i.id} href={isManager ? `/items/${i.id}/edit` : null}>
                      <td><div>{i.description}</div><div className="code">{i.code}</div></td>
                      <td className="text-end"><span className="badge badge-low">{i.qtyOnHand}</span></td>
                      <td className="text-end text-muted">{i.reorderLevel}</td>
                    </RowLink>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function Stat({ icon, tone, label, value, money: isMoney }: { icon: string; tone?: string; label: string; value: string; money?: boolean }) {
  return (
    <div className="col-sm-6 col-xl-3">
      <div className="stat">
        <span className={`stat-icon${tone ? ' ' + tone : ''}`}><i className={`bi ${icon}`}></i></span>
        <div className="stat-label">{label}</div>
        <div className={`stat-value${isMoney ? ' money' : ''}`}>{value}</div>
      </div>
    </div>
  );
}
