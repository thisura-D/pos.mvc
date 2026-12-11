'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Field, invalid } from '@/components/ui';
import { TITLES, type FormState } from '@/lib/validation';

type Values = Record<string, string>;

export default function CustomerForm({ action, initial, isNew, cancelHref, currency }: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: Values;
  isNew: boolean;
  cancelHref: string;
  currency: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const v = state.values ?? initial;
  const e = state.errors ?? {};
  // A new key after each failed save re-applies the typed values to the inputs.
  const k = JSON.stringify(state.values ?? null);

  return (
    <form action={formAction} noValidate key={k}>
      {state.error && <div className="alert alert-danger"><i className="bi bi-exclamation-triangle me-2"></i>{state.error}</div>}
      <div className="panel mb-3">
        <div className="panel-head"><h2>Personal details</h2></div>
        <div className="panel-body row g-3">
          <Field label="Title" name="title" error={e.title} className="col-md-2">
            <select id="title" name="title" className={invalid(e.title, 'form-select')} defaultValue={v.title ?? ''}>
              <option value="">—</option>
              {TITLES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Full name" name="name" error={e.name} className="col-md-6">
            <input id="name" name="name" className={invalid(e.name)} defaultValue={v.name ?? ''} autoFocus />
          </Field>
          <Field label="Date of birth" name="dob" error={e.dob}>
            <input id="dob" name="dob" type="date" className={invalid(e.dob)} defaultValue={v.dob ?? ''} />
          </Field>
          <Field label="Phone" name="phone" error={e.phone}>
            <input id="phone" name="phone" className={invalid(e.phone)} defaultValue={v.phone ?? ''} placeholder="07X XXX XXXX" />
          </Field>
          <Field label="Email" name="email" error={e.email}>
            <input id="email" name="email" type="email" className={invalid(e.email)} defaultValue={v.email ?? ''} />
          </Field>
          <div className="col-md-4">
            <label className="form-label" htmlFor="salary">Salary</label>
            <div className="input-group has-validation">
              <span className="input-group-text">{currency}</span>
              <input id="salary" name="salary" type="number" step="0.01" min="0" className={invalid(e.salary)} defaultValue={v.salary ?? ''} />
              {e.salary && <div className="invalid-feedback">{e.salary}</div>}
            </div>
          </div>
        </div>
      </div>

      <div className="panel mb-4">
        <div className="panel-head"><h2>Address</h2></div>
        <div className="panel-body row g-3">
          <Field label="Street address" name="address" error={e.address} className="col-12">
            <input id="address" name="address" className={invalid(e.address)} defaultValue={v.address ?? ''} />
          </Field>
          <Field label="City" name="city" error={e.city} className="col-md-5">
            <input id="city" name="city" className={invalid(e.city)} defaultValue={v.city ?? ''} />
          </Field>
          <Field label="Province" name="province" error={e.province} className="col-md-4">
            <input id="province" name="province" className={invalid(e.province)} defaultValue={v.province ?? ''} />
          </Field>
          <Field label="Postal code" name="postalCode" error={e.postalCode} className="col-md-3">
            <input id="postalCode" name="postalCode" className={invalid(e.postalCode)} defaultValue={v.postalCode ?? ''} />
          </Field>
        </div>
      </div>

      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-primary px-4" disabled={pending}>{isNew ? 'Save customer' : 'Save changes'}</button>
        <Link href={cancelHref} className="btn btn-outline-secondary">Cancel</Link>
      </div>
    </form>
  );
}
