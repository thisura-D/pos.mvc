import { PageHead } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { appConfig } from '@/lib/config';
import { customerCode } from '@/lib/format';
import { orNotFound, parseId } from '@/lib/params';
import { getCustomer } from '@/lib/services/customers';
import { saveCustomer } from '../../actions';
import CustomerForm from '../../CustomerForm';

export const metadata = { title: 'Edit customer' };

export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = parseId((await params).id);
  const c = await orNotFound(getCustomer(id));
  const initial = Object.fromEntries(
    Object.entries(c).map(([k, val]) => [k, val === null ? '' : String(val)]),
  );
  return (
    <>
      <PageHead title={`Edit ${c.name}`} subtitle={customerCode(c.id)} />
      <CustomerForm action={saveCustomer.bind(null, id)} initial={initial} isNew={false} cancelHref={`/customers/${id}`} currency={appConfig.currency} />
    </>
  );
}
