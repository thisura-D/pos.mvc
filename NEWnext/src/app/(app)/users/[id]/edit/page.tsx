import { PageHead } from '@/components/ui';
import { requireManager } from '@/lib/auth';
import { orNotFound, parseId } from '@/lib/params';
import { getUser } from '@/lib/services/users';
import { editUser } from '../../actions';
import { EditUserForm } from '../../UserForms';

export const metadata = { title: 'Edit user' };

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireManager();
  const id = parseId((await params).id);
  const user = await orNotFound(getUser(id));
  return (
    <>
      <PageHead title={`Edit ${user.username}`} back={{ href: '/users', label: 'Users' }} />
      <EditUserForm action={editUser.bind(null, id)} initial={{ fullName: user.fullName, role: user.role }} />
    </>
  );
}
