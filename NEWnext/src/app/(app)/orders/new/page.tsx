import { PageHead } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { appConfig } from '@/lib/config';
import { customerCode } from '@/lib/format';
import { first } from '@/lib/params';
import { allCustomers } from '@/lib/services/customers';
import { allItems } from '@/lib/services/items';
import NewSale from './NewSale';

export const metadata = { title: 'New sale' };

export default async function NewSalePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const [items, customers, params] = await Promise.all([allItems(), allCustomers(), searchParams]);
  const wanted = first(params.customerId);
  const initialCustomerId = customers.some((c) => String(c.id) === wanted) ? wanted : '';

  return (
    <>
      <PageHead title="New sale" subtitle="Type an item code or name, set the quantity, press Enter." />
      <NewSale
        items={items}
        customers={customers.map((c) => ({ id: c.id, label: `${c.name} · ${customerCode(c.id)}${c.phone ? ' · ' + c.phone : ''}` }))}
        currency={appConfig.currency}
        initialCustomerId={initialCustomerId}
      />
    </>
  );
}
