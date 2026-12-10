'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Field, invalid } from '@/components/ui';
import { ROLES, ROLE_LABELS, type FormState } from '@/lib/validation';

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

function GlobalError({ state }: { state: FormState }) {
  return state.error ? <div className="alert alert-danger"><i className="bi bi-exclamation-triangle me-2"></i>{state.error}</div> : null;
}

function RoleSelect({ value, error }: { value: string; error?: string }) {
  return (
    <select id="role" name="role" className={invalid(error, 'form-select')} defaultValue={value}>
      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
    </select>
  );
}

function Buttons({ label, pending }: { label: string; pending: boolean }) {
  return (
    <div className="d-flex gap-2">
      <button type="submit" className="btn btn-primary px-4" disabled={pending}>{label}</button>
      <Link href="/users" className="btn btn-outline-secondary">Cancel</Link>
    </div>
  );
}

function PasswordFields({ e, autoFocus, newLabel }: { e: Record<string, string>; autoFocus?: boolean; newLabel: string }) {
  return (
    <>
      <Field label={newLabel} name="password" error={e.password} hint="At least 8 characters." className="col-md-6">
        <input id="password" name="password" type="password" className={invalid(e.password)} autoComplete="new-password" autoFocus={autoFocus} />
      </Field>
      <Field label={`Confirm ${newLabel.toLowerCase()}`} name="confirmPassword" error={e.confirmPassword} className="col-md-6">
        <input id="confirmPassword" name="confirmPassword" type="password" className={invalid(e.confirmPassword)} autoComplete="new-password" />
      </Field>
    </>
  );
}

export function NewUserForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, {});
  const v = state.values ?? {};
  const e = state.errors ?? {};
  return (
    <form action={formAction} noValidate key={JSON.stringify(state.values ?? null)}>
      <GlobalError state={state} />
      <div className="panel mb-4">
        <div className="panel-body row g-3">
          <Field label="Full name" name="fullName" error={e.fullName} className="col-md-6">
            <input id="fullName" name="fullName" className={invalid(e.fullName)} defaultValue={v.fullName ?? ''} autoFocus />
          </Field>
          <Field label="Username" name="username" error={e.username} className="col-md-3">
            <input id="username" name="username" className={invalid(e.username)} defaultValue={v.username ?? ''} autoCapitalize="none" autoComplete="off" />
          </Field>
          <Field label="Role" name="role" error={e.role} className="col-md-3">
            <RoleSelect value={v.role ?? 'CASHIER'} error={e.role} />
          </Field>
          <PasswordFields e={e} newLabel="Password" />
        </div>
      </div>
      <Buttons label="Create login" pending={pending} />
    </form>
  );
}

export function EditUserForm({ action, initial }: { action: Action; initial: { fullName: string; role: string } }) {
  const [state, formAction, pending] = useActionState(action, {});
  const v = state.values ?? initial;
  const e = state.errors ?? {};
  return (
    <form action={formAction} noValidate key={JSON.stringify(state.values ?? null)}>
      <GlobalError state={state} />
      <div className="panel mb-4">
        <div className="panel-body row g-3">
          <Field label="Full name" name="fullName" error={e.fullName} className="col-md-8">
            <input id="fullName" name="fullName" className={invalid(e.fullName)} defaultValue={v.fullName ?? ''} />
          </Field>
          <Field label="Role" name="role" error={e.role} className="col-md-4">
            <RoleSelect value={v.role ?? 'CASHIER'} error={e.role} />
          </Field>
        </div>
      </div>
      <Buttons label="Save changes" pending={pending} />
    </form>
  );
}

export function PasswordForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} noValidate>
      <GlobalError state={state} />
      <div className="panel mb-4">
        <div className="panel-body row g-3">
          <PasswordFields e={state.errors ?? {}} autoFocus newLabel="New password" />
        </div>
      </div>
      <Buttons label="Change password" pending={pending} />
    </form>
  );
}
