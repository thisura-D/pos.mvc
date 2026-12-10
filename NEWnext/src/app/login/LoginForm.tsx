'use client';

import { useActionState } from 'react';
import { login, type LoginState } from './actions';

export default function LoginForm({ next, loggedOut }: { next: string; loggedOut: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login.bind(null, next), {});
  return (
    <>
      {state.error && (
        <div className="alert alert-danger py-2" role="alert">
          <i className="bi bi-exclamation-triangle me-2"></i>{state.error}
        </div>
      )}
      {loggedOut && !state.error && (
        <div className="alert alert-success py-2" role="status">
          <i className="bi bi-check-circle me-2"></i>You&apos;ve been signed out.
        </div>
      )}
      <form action={action}>
        <div className="mb-3">
          <label className="form-label" htmlFor="username">Username</label>
          <input id="username" name="username" className="form-control" autoComplete="username" autoCapitalize="none"
                 required autoFocus defaultValue={state.username ?? ''} key={state.username ?? ''} />
        </div>
        <div className="mb-4">
          <label className="form-label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" className="form-control" autoComplete="current-password" required />
        </div>
        <button type="submit" className="btn btn-primary w-100 py-2" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </>
  );
}
