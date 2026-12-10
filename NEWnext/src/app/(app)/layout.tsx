import Shell from '@/components/Shell';
import { requireUser } from '@/lib/auth';
import { readFlash } from '@/lib/flash';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <Shell user={user} flash={await readFlash()}>{children}</Shell>;
}
