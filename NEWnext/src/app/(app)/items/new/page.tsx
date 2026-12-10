import { PageHead } from '@/components/ui';
import { requireManager } from '@/lib/auth';
import { appConfig } from '@/lib/config';
import { saveItem } from '../actions';
import ItemForm from '../ItemForm';

export const metadata = { title: 'Add item' };

export default async function NewItemPage() {
  await requireManager();
  return (
    <>
      <PageHead title="Add item" back={{ href: '/items', label: 'Items' }} />
      <ItemForm action={saveItem.bind(null, null)} initial={{}} isNew currency={appConfig.currency} />
    </>
  );
}
