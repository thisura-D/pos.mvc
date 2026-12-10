'use client';

import { useActionState, useMemo, useRef, useState } from 'react';
import { submitSale, type SaleState } from '../actions';

export type SaleItem = { id: number; code: string; description: string; packSize: string | null; unitPrice: string; qtyOnHand: number };
export type SaleCustomer = { id: number; label: string };
type Line = { item: SaleItem; qty: number; discount: number };

// Display only. The server recalculates every amount in exact decimals.
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function lineTotals(line: Line) {
  const gross = round2(Number(line.item.unitPrice) * line.qty);
  const discount = round2((gross * line.discount) / 100);
  return { gross, discount, total: round2(gross - discount) };
}

export default function NewSale({ items, customers, currency, initialCustomerId }: {
  items: SaleItem[];
  customers: SaleCustomer[];
  currency: string;
  initialCustomerId: string;
}) {
  const [state, formAction, pending] = useActionState<SaleState, FormData>(submitSale, {});
  const [customerId, setCustomerId] = useState(initialCustomerId);
  const [cart, setCart] = useState<Line[]>([]);
  const [search, setSearch] = useState('');
  const [qty, setQty] = useState('1');
  const [discount, setDiscount] = useState('0');
  const [addError, setAddError] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const findItem = (text: string): SaleItem | null => {
    const value = text.trim().toLowerCase();
    if (!value) return null;
    const code = value.split(' — ')[0];
    const byCode = items.find((i) => i.code.toLowerCase() === code);
    if (byCode) return byCode;
    const byName = items.filter((i) => i.description.toLowerCase() === value);
    return byName.length === 1 ? byName[0] : null;
  };
  const matched = findItem(search);

  const totals = useMemo(() => {
    let subtotal = 0, disc = 0, units = 0;
    for (const line of cart) {
      const t = lineTotals(line);
      subtotal += t.gross; disc += t.discount; units += line.qty;
    }
    return { subtotal, discount: disc, total: round2(subtotal - disc), units };
  }, [cart]);

  function add() {
    setAddError('');
    const item = findItem(search);
    const q = Math.floor(Number(qty));
    const d = Number(discount);
    if (!item) { setAddError('Pick an item from the list or type its exact code.'); searchRef.current?.focus(); return; }
    if (!(q >= 1)) { setAddError('Quantity must be at least 1.'); return; }
    if (!(d >= 0 && d <= 100)) { setAddError('Discount must be between 0 and 100%.'); return; }

    const existing = cart.find((l) => l.item.id === item.id);
    const newQty = (existing?.qty ?? 0) + q;
    if (newQty > item.qtyOnHand) {
      setAddError(`Only ${item.qtyOnHand} of ${item.description} in stock` + (existing ? ` (${existing.qty} already in cart).` : '.'));
      return;
    }
    setCart(existing
      ? cart.map((l) => (l.item.id === item.id ? { ...l, qty: newQty, discount: d } : l))
      : [...cart, { item, qty: q, discount: d }]);
    setSearch(''); setQty('1'); setDiscount('0');
    searchRef.current?.focus();
  }

  const update = (id: number, patch: Partial<Line>) => setCart(cart.map((l) => (l.item.id === id ? { ...l, ...patch } : l)));
  const onEnter = (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); add(); } };

  const payload = JSON.stringify(cart.map((l) => ({ itemId: l.item.id, quantity: l.qty, discountPercent: l.discount })));

  return (
    <>
      <datalist id="item-options">
        {items.filter((i) => i.qtyOnHand > 0).map((i) => (
          <option key={i.id} value={`${i.code} — ${i.description}`} label={`${currency} ${fmt(Number(i.unitPrice))} · ${i.qtyOnHand} in stock`} />
        ))}
      </datalist>

      <form action={formAction} noValidate>
        {state.error && <div className="alert alert-danger"><i className="bi bi-exclamation-triangle me-2"></i>{state.error}</div>}
        <input type="hidden" name="lines" value={payload} />

        <div className="row g-4">
          <div className="col-lg-8">
            <div className="panel mb-4">
              <div className="panel-body row g-3 align-items-end">
                <div className="col-md-12">
                  <label className="form-label" htmlFor="customerId">Customer</label>
                  <select id="customerId" name="customerId" className="form-select" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                    <option value="">Walk-in customer</option>
                    {customers.map((c) => <option key={c.id} value={String(c.id)}>{c.label}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="panel mb-4">
              <div className="panel-head"><h2>Add item</h2></div>
              <div className="panel-body row g-3 align-items-end">
                <div className="col-md-6">
                  <label className="form-label" htmlFor="item-search">Item</label>
                  <input id="item-search" ref={searchRef} className="form-control" list="item-options" autoComplete="off"
                         placeholder="Code or name…" autoFocus value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={onEnter} />
                  <div className="stock-hint mt-1">
                    {matched ? `${matched.description}${matched.packSize ? ` (${matched.packSize})` : ''} · ${fmt(Number(matched.unitPrice))} · ${matched.qtyOnHand} in stock` : ' '}
                  </div>
                </div>
                <div className="col-4 col-md-2">
                  <label className="form-label" htmlFor="item-qty">Qty</label>
                  <input id="item-qty" type="number" min="1" step="1" className="form-control" value={qty} onChange={(e) => setQty(e.target.value)} onKeyDown={onEnter} />
                </div>
                <div className="col-4 col-md-2">
                  <label className="form-label" htmlFor="item-discount">Disc. %</label>
                  <input id="item-discount" type="number" min="0" max="100" step="0.5" className="form-control" value={discount} onChange={(e) => setDiscount(e.target.value)} onKeyDown={onEnter} />
                </div>
                <div className="col-4 col-md-2">
                  <button type="button" id="add-item" className="btn btn-primary w-100" onClick={add}><i className="bi bi-plus-lg"></i> Add</button>
                </div>
                <div className="col-12"><div className="text-danger small">{addError}</div></div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head"><h2>Cart</h2><span className="text-muted small">{cart.length ? `${totals.units} unit(s)` : ''}</span></div>
              {cart.length === 0 ? (
                <div className="empty-state"><i className="bi bi-cart"></i><p>The cart is empty.</p></div>
              ) : (
                <div className="table-responsive">
                  <table className="table" id="cart-table">
                    <thead>
                      <tr><th>Item</th><th className="text-end">Price</th><th style={{ width: '7rem' }}>Qty</th>
                        <th style={{ width: '7rem' }}>Disc. %</th><th className="text-end">Total</th><th></th></tr>
                    </thead>
                    <tbody>
                      {cart.map((line) => (
                        <tr key={line.item.id}>
                          <td>
                            <div className="fw-medium">{line.item.description}</div>
                            <div className="stock-hint">{line.item.code}{line.item.packSize ? ` · ${line.item.packSize}` : ''} · {line.item.qtyOnHand} in stock</div>
                          </td>
                          <td className="text-end money">{fmt(Number(line.item.unitPrice))}</td>
                          <td>
                            <CartNumber value={line.qty} min={1} max={line.item.qtyOnHand} step={1} label="Quantity"
                                        parse={(v) => Math.floor(v)} onCommit={(qty) => update(line.item.id, { qty })} />
                          </td>
                          <td>
                            <CartNumber value={line.discount} min={0} max={100} step={0.5} label="Discount percent"
                                        parse={(v) => v} onCommit={(discount) => update(line.item.id, { discount })} />
                          </td>
                          <td className="text-end money fw-semibold">{fmt(lineTotals(line).total)}</td>
                          <td className="text-end">
                            <button type="button" className="btn btn-sm btn-outline-danger btn-icon" title="Remove"
                                    onClick={() => setCart(cart.filter((l) => l.item.id !== line.item.id))}><i className="bi bi-x-lg"></i></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="col-lg-4">
            <div className="sale-total position-sticky" style={{ top: '1.5rem' }}>
              <div className="row-line"><span>Subtotal</span><span className="money" id="t-subtotal">{fmt(totals.subtotal)}</span></div>
              <div className="row-line"><span>Discount</span><span className="money" id="t-discount">-{fmt(totals.discount)}</span></div>
              <div className="grand"><span>Total</span><span className="money" id="t-total">{fmt(totals.total)}</span></div>
              <button type="submit" id="place-order" className="btn btn-sale w-100 mt-3 py-2" disabled={cart.length === 0 || pending}>
                <i className="bi bi-check2-circle me-1"></i> {pending ? 'Placing order…' : 'Place order'}
              </button>
              <div className="small mt-2" style={{ color: '#8b97a4' }}>Prices and stock are checked again when you place the order.</div>
            </div>
          </div>
        </div>
      </form>
    </>
  );
}

/**
 * Number box in a cart row. Valid values update the totals as you type or click
 * the arrows; anything else is corrected when you leave the box. Enter doesn't
 * submit the order.
 */
function CartNumber({ value, min, max, step, label, parse, onCommit }: {
  value: number; min: number; max: number; step: number; label: string;
  parse: (v: number) => number; onCommit: (v: number) => void;
}) {
  const [text, setText] = useState(String(value));
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) { setLastValue(value); setText(String(value)); } // changed from outside

  const clamp = (v: number) => Math.min(Math.max(v, min), max);
  return (
    <input type="number" className="form-control form-control-sm" min={min} max={max} step={step} aria-label={label}
           value={text}
           onChange={(e) => {
             setText(e.target.value);
             const v = parse(Number(e.target.value));
             if (e.target.value !== '' && Number.isFinite(v) && v >= min && v <= max) onCommit(v);
           }}
           onBlur={() => {
             const v = parse(Number(text));
             const fixed = text === '' || !Number.isFinite(v) ? min : clamp(v);
             setText(String(fixed));
             onCommit(fixed);
           }}
           onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }} />
  );
}
