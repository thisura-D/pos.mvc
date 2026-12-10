import Link from 'next/link';
import ConfirmForm from '@/components/ConfirmForm';
import RowLink from '@/components/RowLink';
import { EmptyState, PageHead, Pager, SearchBox } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { appConfig } from '@/lib/config';
import { money } from '@/lib/format';
import { first } from '@/lib/params';
import { isLowStock, searchItems } from '@/lib/services/items';
import { pageNumber } from '@/lib/services/page';
import { removeItem } from './actions';

export const metadata = { title: 'Items' };

export default async function ItemsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const params = await searchParams;
  const q = first(params.q).trim();
  const page = await searchItems(q, pageNumber(params.page), appConfig.pageSize);
  const isManager = user.role === 'MANAGER';

  return (
    <>
      <PageHead title="Items" subtitle={`${page.totalElements} item(s) in the catalogue`}>
        <div className="d-flex gap-2 flex-wrap">
          <SearchBox action="/items" placeholder="Search code or description" q={q} />
          {isManager && <Link href="/items/new" className="btn btn-primary"><i className="bi bi-plus-lg me-1"></i> Add item</Link>}
        </div>
      </PageHead>

      <div className="panel">
        {page.content.length === 0 ? (
          <EmptyState icon="bi-box-seam" message={q === '' ? 'No items yet.' : 'No items match your search.'} />
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr><th>Code</th><th>Description</th><th>Pack size</th><th className="text-end">Unit price</th>
                  <th className="text-end">On hand</th>{isManager && <th className="text-end">Actions</th>}</tr>
              </thead>
              <tbody>
                {page.content.map((i) => (
                  <RowLink key={i.id} href={isManager ? `/items/${i.id}/edit` : null}>
                    <td className="code">{i.code}</td>
                    <td className="fw-medium">{i.description}</td>
                    <td>{i.packSize ?? '—'}</td>
                    <td className="text-end money">{money(i.unitPrice)}</td>
                    <td className="text-end">
                      <span className={`badge ${isLowStock(i) ? 'badge-low' : 'badge-ok'}`} title={isLowStock(i) ? 'At or below reorder level' : undefined}>{i.qtyOnHand}</span>
                    </td>
                    {isManager && (
                      <td className="text-end text-nowrap">
                        <Link href={`/items/${i.id}/edit`} className="btn btn-sm btn-outline-secondary btn-icon" title="Edit"><i className="bi bi-pencil"></i></Link>
                        <ConfirmForm action={removeItem.bind(null, i.id)} message={`Delete ${i.description}? This can't be undone.`} className="d-inline ms-1">
                          <button className="btn btn-sm btn-outline-danger btn-icon" title="Delete"><i className="bi bi-trash"></i></button>
                        </ConfirmForm>
                      </td>
                    )}
                  </RowLink>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pager page={page} url="/items" q={q} />
    </>
  );
}
