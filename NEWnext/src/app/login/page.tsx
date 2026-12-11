import { redirect } from 'next/navigation';
import { appConfig } from '@/lib/config';
import { getCurrentUser } from '@/lib/auth';
import { first } from '@/lib/params';
import LoginForm from './LoginForm';

export const metadata = { title: 'Sign in' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (await getCurrentUser()) redirect('/');
  const params = await searchParams;
  return (
    <div className="login-page">
      <main className="login-card">
        <div className="login-brand">
          <span className="brand-mark"><i className="bi bi-shop"></i></span>
          <span>{appConfig.shopName}</span>
        </div>
        <h1>Sign in</h1>
        <p className="subtitle">Use the login your manager gave you.</p>
        <LoginForm next={first(params.next)} loggedOut={first(params.logout) !== ''} />
      </main>
    </div>
  );
}
