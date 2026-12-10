import Link from 'next/link';
import RowLink from '@/components/RowLink';
import { EmptyState, PageHead, Pager, SearchBox } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { appConfig } from '@/lib/config';
import { dateTime, money, orderNumber } from '@/lib/format';
import { first } from '@/lib/params';
import { searchOrders } from '@/lib/services/orders';
import { pageNumber } from '@/lib/services/page';

export const metadata = { title: 'Orders' };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const params = await searchParams;
  const q = first(params.q).trim();
  const page = await searchOrders(q, pageNumber(params.page), appConfig.pageSize);

  return (
    <>
      <PageHead title="Orders" subtitle={`${page.totalElements} order(s)`}>
        <div className="d-flex gap-2 flex-wrap">
          <SearchBox action="/orders" placeholder="Order number or customer" q={q} />
          <Link href="/orders/new" className="btn btn-primary"><i className="bi bi-plus-lg me-1"></i> New sale</Link>
        </div>
      </PageHead>

      <div className="panel">
        {page.content.length === 0 ? (
          <EmptyState icon="bi-receipt" message={q === '' ? 'No orders yet.' : 'No orders match your search.'} />
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th className="text-end">Discount</th><th className="text-end">Total</th></tr></thead>
              <tbody>
                {page.content.map((o) => (
                  <RowLink key={o.id} href={`/orders/${o.id}`}>
                    <td className="code">{orderNumber(o.id)}</td>
                    <td className="text-muted">{dateTime(o.orderDate)}</td>
                    <td>{o.customerName ?? <span className="badge badge-walkin">Walk-in</span>}</td>
                    <td className="text-end money text-muted">{money(o.discountTotal)}</td>
                    <td className="text-end money fw-semibold">{money(o.total)}</td>
                  </RowLink>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pager page={page} url="/orders" q={q} />
    </>
  );
}
