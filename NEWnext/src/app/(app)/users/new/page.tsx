import { PageHead } from '@/components/ui';
import { requireManager } from '@/lib/auth';
import { addUser } from '../actions';
import { NewUserForm } from '../UserForms';

export const metadata = { title: 'Add user' };

export default async function NewUserPage() {
  await requireManager();
  return (
    <>
      <PageHead title="Add user" back={{ href: '/users', label: 'Users' }} />
      <NewUserForm action={addUser} />
    </>
  );
}
