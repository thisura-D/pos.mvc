import Shell from '@/components/Shell';
import { getCurrentUser } from '@/lib/auth';
import AppNotFound from './(app)/not-found';

/** URLs that match no page at all. Shown inside the sidebar when signed in. */
export default async function NotFound() {
  const user = await getCurrentUser();
  const body = <div className="content"><AppNotFound /></div>;
  return user ? <Shell user={user}><AppNotFound /></Shell> : body;
}
