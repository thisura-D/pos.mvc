import Link from 'next/link';
import ConfirmForm from '@/components/ConfirmForm';
import RowLink from '@/components/RowLink';
import { EmptyState, PageHead, Pager, SearchBox } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { appConfig } from '@/lib/config';
import { customerCode } from '@/lib/format';
import { first } from '@/lib/params';
import { searchCustomers } from '@/lib/services/customers';
import { pageNumber } from '@/lib/services/page';
import { removeCustomer } from './actions';

export const metadata = { title: 'Customers' };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const params = await searchParams;
  const q = first(params.q).trim();
  const page = await searchCustomers(q, pageNumber(params.page), appConfig.pageSize);
  const isManager = user.role === 'MANAGER';

  return (
    <>
      <PageHead title="Customers" subtitle={`${page.totalElements} customer(s)`}>
        <div className="d-flex gap-2 flex-wrap">
          <SearchBox action="/customers" placeholder="Search name, city or phone" q={q} />
          <Link href="/customers/new" className="btn btn-primary"><i className="bi bi-person-plus me-1"></i> Add customer</Link>
        </div>
      </PageHead>

      <div className="panel">
        {page.content.length === 0 ? (
          <EmptyState icon="bi-people" message={q === '' ? 'No customers yet.' : 'No customers match your search.'} />
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead><tr><th>Code</th><th>Name</th><th>Phone</th><th>City</th><th className="text-end">Actions</th></tr></thead>
              <tbody>
                {page.content.map((c) => (
                  <RowLink key={c.id} href={`/customers/${c.id}`}>
                    <td className="code">{customerCode(c.id)}</td>
                    <td className="fw-medium">{c.title}. {c.name}</td>
                    <td>{c.phone ?? '—'}</td>
                    <td>{c.city ?? '—'}</td>
                    <td className="text-end text-nowrap">
                      <Link href={`/orders/new?customerId=${c.id}`} className="btn btn-sm btn-outline-primary btn-icon me-1" title="New sale for this customer"><i className="bi bi-cart-plus"></i></Link>
                      <Link href={`/customers/${c.id}/edit`} className="btn btn-sm btn-outline-secondary btn-icon" title="Edit"><i className="bi bi-pencil"></i></Link>
                      {isManager && (
                        <ConfirmForm action={removeCustomer.bind(null, c.id)} message={`Delete ${c.name}? This can't be undone.`} className="d-inline ms-1">
                          <button className="btn btn-sm btn-outline-danger btn-icon" title="Delete"><i className="bi bi-trash"></i></button>
                        </ConfirmForm>
                      )}
                    </td>
                  </RowLink>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pager page={page} url="/customers" q={q} />
    </>
  );
}
