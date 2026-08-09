'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateOrder, restockOrder } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';
import { Card, Field } from '@/components/admin/ui';
import { orderStatusLabel } from '@/lib/utils';

const STATUSES = ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded'];
const PAY_STATUSES = ['pending', 'paid', 'failed', 'refunded', 'cod_pending', 'cod_collected'];

export function OrderControls({ order }: { order: any }) {
  const [status, setStatus] = useState(order.status);
  const [payment, setPayment] = useState(order.payment_status);
  const [courier, setCourier] = useState(order.courier_name ?? '');
  const [awb, setAwb] = useState(order.tracking_number ?? '');
  const [url, setUrl] = useState(order.tracking_url ?? '');
  const [note, setNote] = useState(order.admin_note ?? '');
  const [busy, setBusy] = useState(false);
  const { push } = useToast();
  const router = useRouter();

  async function save() {
    setBusy(true);
    const res = await updateOrder(order.id, {
      status, payment_status: payment,
      courier_name: courier || null, tracking_number: awb || null, tracking_url: url || null,
      admin_note: note || null,
    });
    setBusy(false);
    if (!res.ok) { push(res.error ?? 'Could not update', 'error'); return; }
    push('Order updated'); router.refresh();
  }

  async function restock() {
    if (!confirm('Return these items to stock?')) return;
    setBusy(true);
    const res = await restockOrder(order.id);
    setBusy(false);
    push(res.ok ? 'Items returned to stock' : (res.error ?? 'Failed'), res.ok ? 'ok' : 'error');
    router.refresh();
  }

  return (
    <Card>
      <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Manage</h2>
      <Field label="Order status">
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => <option key={s} value={s}>{orderStatusLabel(s)}</option>)}
        </select>
      </Field>
      <Field label="Payment status">
        <select className="input" value={payment} onChange={(e) => setPayment(e.target.value)}>
          {PAY_STATUSES.map((s) => <option key={s} value={s}>{orderStatusLabel(s)}</option>)}
        </select>
      </Field>
      <Field label="Courier"><input className="input" value={courier} onChange={(e) => setCourier(e.target.value)} /></Field>
      <Field label="Tracking number"><input className="input" value={awb} onChange={(e) => setAwb(e.target.value)} /></Field>
      <Field label="Tracking URL"><input className="input" value={url} onChange={(e) => setUrl(e.target.value)} /></Field>
      <Field label="Internal note"><textarea rows={2} className="input resize-none" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <button onClick={save} disabled={busy} className="btn-brass btn-sm w-full">{busy ? 'Saving…' : 'Update Order'}</button>
      <button onClick={restock} disabled={busy} className="btn-ghost btn-sm mt-2 w-full">Restock Items</button>
    </Card>
  );
}
