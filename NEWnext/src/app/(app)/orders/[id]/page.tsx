import { Fragment } from 'react';
import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { appConfig } from '@/lib/config';
import { dateTime, money, number, orderNumber } from '@/lib/format';
import { first, orNotFound, parseId } from '@/lib/params';
import { getOrder } from '@/lib/services/orders';
import PrintButton from './PrintButton';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  return { title: /^\d+$/.test(id) ? orderNumber(Number(id)) : 'Order' };
}

export default async function OrderPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const id = parseId((await params).id);
  const o = await orNotFound(getOrder(id));
  const placed = first((await searchParams).placed) !== '';
  const units = o.lines.reduce((n, l) => n + l.quantity, 0);

  return (
    <>
      <div className="page-head no-print">
        <div>
          <Link href="/orders" className="small text-decoration-none"><i className="bi bi-arrow-left"></i> Orders</Link>
          <h1>{orderNumber(o.id)}</h1>
        </div>
        <div className="d-flex gap-2">
          <PrintButton />
          <Link href="/orders/new" className="btn btn-primary"><i className="bi bi-plus-lg me-1"></i> New sale</Link>
        </div>
      </div>

      {placed && (
        <div className="alert alert-success no-print">
          <i className="bi bi-check-circle me-2"></i>Order placed. Total <strong>{money(o.total)}</strong>.
        </div>
      )}

      <div className="receipt">
        <h2>{appConfig.shopName}</h2>
        <div className="text-center text-muted">Sales receipt</div>
        <div className="rule"></div>
        <table>
          <tbody>
            <tr><td>Order</td><td className="text-end">{orderNumber(o.id)}</td></tr>
            <tr><td>Date</td><td className="text-end">{dateTime(o.orderDate)}</td></tr>
            <tr><td>Customer</td>
              <td className="text-end">
                {o.customerId ? <Link href={`/customers/${o.customerId}`}>{o.customerName}</Link> : <span>Walk-in</span>}
              </td></tr>
            {o.servedBy && <tr><td>Served by</td><td className="text-end">{o.servedBy}</td></tr>}
          </tbody>
        </table>
        <div className="rule"></div>
        <table>
          <tbody>
            {o.lines.map((l) => (
              <Fragment key={l.id}>
                <tr><td colSpan={2}>{l.itemDescription}</td></tr>
                <tr>
                  <td className="text-muted ps-2">
                    {l.quantity} × {number(l.unitPrice)}
                    {Number(l.discountPercent) > 0 && <> (-{number(l.discountPercent)}%)</>}
                  </td>
                  <td className="text-end">{number(l.lineTotal)}</td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
        <div className="rule"></div>
        <table>
          <tbody>
            <tr><td>Subtotal</td><td className="text-end">{number(o.subtotal)}</td></tr>
            <tr><td>Discount</td><td className="text-end">-{number(o.discountTotal)}</td></tr>
            <tr className="total-line"><td>TOTAL</td><td className="text-end">{money(o.total)}</td></tr>
          </tbody>
        </table>
        <div className="rule"></div>
        <div className="text-center text-muted">{units} item(s) · Thank you for shopping with us</div>
      </div>
    </>
  );
}
