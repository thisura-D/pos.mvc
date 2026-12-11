'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Field, invalid } from '@/components/ui';
import type { FormState } from '@/lib/validation';

export default function ItemForm({ action, initial, isNew, currency }: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: Record<string, string>;
  isNew: boolean;
  currency: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const v = state.values ?? initial;
  const e = state.errors ?? {};

  return (
    <form action={formAction} noValidate key={JSON.stringify(state.values ?? null)}>
      {state.error && <div className="alert alert-danger"><i className="bi bi-exclamation-triangle me-2"></i>{state.error}</div>}
      <div className="panel mb-4">
        <div className="panel-body row g-3">
          <Field label="Item code" name="code" error={e.code} className="col-md-3">
            <input id="code" name="code" className={invalid(e.code, 'form-control text-uppercase')} defaultValue={v.code ?? ''} autoFocus placeholder="e.g. I009" />
          </Field>
          <Field label="Description" name="description" error={e.description} className="col-md-6">
            <input id="description" name="description" className={invalid(e.description)} defaultValue={v.description ?? ''} />
          </Field>
          <Field label="Pack size" name="packSize" error={e.packSize} className="col-md-3">
            <input id="packSize" name="packSize" className={invalid(e.packSize)} defaultValue={v.packSize ?? ''} placeholder="e.g. 1kg" />
          </Field>
          <div className="col-md-4">
            <label className="form-label" htmlFor="unitPrice">Unit price</label>
            <div className="input-group has-validation">
              <span className="input-group-text">{currency}</span>
              <input id="unitPrice" name="unitPrice" type="number" step="0.01" min="0" className={invalid(e.unitPrice)} defaultValue={v.unitPrice ?? ''} />
              {e.unitPrice && <div className="invalid-feedback">{e.unitPrice}</div>}
            </div>
          </div>
          <Field label="Quantity on hand" name="qtyOnHand" error={e.qtyOnHand}>
            <input id="qtyOnHand" name="qtyOnHand" type="number" min="0" step="1" className={invalid(e.qtyOnHand)} defaultValue={v.qtyOnHand ?? '0'} />
          </Field>
          <Field label="Reorder level" name="reorderLevel" error={e.reorderLevel} hint="Shown as low stock at or below this quantity.">
            <input id="reorderLevel" name="reorderLevel" type="number" min="0" step="1" className={invalid(e.reorderLevel)} defaultValue={v.reorderLevel ?? '10'} />
          </Field>
        </div>
      </div>
      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-primary px-4" disabled={pending}>{isNew ? 'Save item' : 'Save changes'}</button>
        <Link href="/items" className="btn btn-outline-secondary">Cancel</Link>
      </div>
    </form>
  );
}
