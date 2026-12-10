import { PageHead } from '@/components/ui';
import { requireManager } from '@/lib/auth';
import { appConfig } from '@/lib/config';
import { orNotFound, parseId } from '@/lib/params';
import { getItem } from '@/lib/services/items';
import { saveItem } from '../../actions';
import ItemForm from '../../ItemForm';

export const metadata = { title: 'Edit item' };

export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) {
  await requireManager();
  const id = parseId((await params).id);
  const item = await orNotFound(getItem(id));
  const initial = {
    code: item.code, description: item.description, packSize: item.packSize ?? '',
    unitPrice: item.unitPrice, qtyOnHand: String(item.qtyOnHand), reorderLevel: String(item.reorderLevel),
  };
  return (
    <>
      <PageHead title={`Edit ${item.description}`} back={{ href: '/items', label: 'Items' }} />
      <ItemForm action={saveItem.bind(null, id)} initial={initial} isNew={false} currency={appConfig.currency} />
    </>
  );
}
