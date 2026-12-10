import { PageHead } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { appConfig } from '@/lib/config';
import { saveCustomer } from '../actions';
import CustomerForm from '../CustomerForm';

export const metadata = { title: 'Add customer' };

export default async function NewCustomerPage() {
  await requireUser();
  return (
    <>
      <PageHead title="Add customer" />
      <CustomerForm action={saveCustomer.bind(null, null)} initial={{}} isNew cancelHref="/customers" currency={appConfig.currency} />
    </>
  );
}
