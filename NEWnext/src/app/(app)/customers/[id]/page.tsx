import Link from 'next/link';
import ConfirmForm from '@/components/ConfirmForm';
import RowLink from '@/components/RowLink';
import { EmptyState, PageHead } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { customerCode, date, dateTime, money, orderNumber } from '@/lib/format';
import { orNotFound, parseId } from '@/lib/params';
import { getCustomer, recentOrdersFor } from '@/lib/services/customers';
import { removeCustomer } from '../actions';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: `Customer ${(await params).id}` };
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = parseId((await params).id);
  const [c, orders] = await Promise.all([orNotFound(getCustomer(id)), recentOrdersFor(id)]);

  return (
    <>
      <PageHead title={`${c.title}. ${c.name}`} subtitle={<span className="code">{customerCode(c.id)}</span>} back={{ href: '/customers', label: 'Customers' }}>
        <div className="d-flex gap-2">
          <Link href={`/orders/new?customerId=${c.id}`} className="btn btn-primary"><i className="bi bi-cart-plus me-1"></i> New sale</Link>
          <Link href={`/customers/${c.id}/edit`} className="btn btn-outline-secondary"><i className="bi bi-pencil me-1"></i> Edit</Link>
          {user.role === 'MANAGER' && (
            <ConfirmForm action={removeCustomer.bind(null, c.id)} message={`Delete ${c.name}? This can't be undone.`}>
              <button className="btn btn-outline-danger" title="Delete"><i className="bi bi-trash"></i></button>
            </ConfirmForm>
          )}
        </div>
      </PageHead>

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="panel">
            <div className="panel-head"><h2>Details</h2></div>
            <dl className="panel-body mb-0 row">
              <dt className="col-5 text-muted fw-normal">Phone</dt><dd className="col-7">{c.phone ?? '—'}</dd>
              <dt className="col-5 text-muted fw-normal">Email</dt><dd className="col-7 text-break">{c.email ?? '—'}</dd>
              <dt className="col-5 text-muted fw-normal">Date of birth</dt><dd className="col-7">{c.dob ? date(c.dob) : '—'}</dd>
              <dt className="col-5 text-muted fw-normal">Salary</dt><dd className="col-7 money">{c.salary ? money(c.salary) : '—'}</dd>
              <dt className="col-5 text-muted fw-normal">Address</dt>
              <dd className="col-7 mb-0">
                <div>{c.address}</div>
                <div>{c.city}</div>
                <div>{c.province ?? ''} {c.postalCode ?? ''}</div>
              </dd>
            </dl>
          </div>
        </div>
        <div className="col-lg-8">
          <div className="panel">
            <div className="panel-head"><h2>Recent orders</h2></div>
            {orders.length === 0 ? (
              <EmptyState icon="bi-receipt" message="No orders for this customer yet." />
            ) : (
              <table className="table">
                <thead><tr><th>Order</th><th>Date</th><th className="text-end">Total</th></tr></thead>
                <tbody>
                  {orders.map((o) => (
                    <RowLink key={o.id} href={`/orders/${o.id}`}>
                      <td className="code">{orderNumber(o.id)}</td>
                      <td className="text-muted">{dateTime(o.orderDate)}</td>
                      <td className="text-end money fw-semibold">{money(o.total)}</td>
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
