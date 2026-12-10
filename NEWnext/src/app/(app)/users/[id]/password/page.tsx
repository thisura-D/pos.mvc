import { PageHead } from '@/components/ui';
import { requireManager } from '@/lib/auth';
import { orNotFound, parseId } from '@/lib/params';
import { getUser } from '@/lib/services/users';
import { setPassword } from '../../actions';
import { PasswordForm } from '../../UserForms';

export const metadata = { title: 'Change password' };

export default async function PasswordPage({ params }: { params: Promise<{ id: string }> }) {
  await requireManager();
  const id = parseId((await params).id);
  const user = await orNotFound(getUser(id));
  return (
    <>
      <PageHead title={`Password for ${user.username}`} back={{ href: '/users', label: 'Users' }} />
      <PasswordForm action={setPassword.bind(null, id, user.username)} />
    </>
  );
}
