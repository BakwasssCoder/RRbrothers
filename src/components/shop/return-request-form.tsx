'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/toast';

const REASONS = [
  { value: 'damaged', label: 'Arrived damaged' },
  { value: 'wrong_item', label: 'Wrong item sent' },
  { value: 'size_issue', label: 'Size / fit issue' },
  { value: 'product_issue', label: 'Product not as described' },
  { value: 'other', label: 'Other' },
];

export function ReturnRequestForm({ orders, userId }: {
  orders: { id: string; order_number: string }[]; userId: string;
}) {
  const [orderId, setOrderId] = useState(orders[0]?.id ?? '');
  const [reason, setReason] = useState('damaged');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const { push } = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const sb = createClient();
    if (!sb) { setBusy(false); push('Could not submit request', 'error'); return; }
    const { error } = await sb.from('returns')
      .insert({ order_id: orderId, user_id: userId, reason, description: description || null });
    setBusy(false);
    if (error) { push('Could not submit request', 'error'); return; }
    push('Return requested — we\'ll be in touch.');
    setDescription('');
  }

  return (
    <form onSubmit={submit} className="panel space-y-4 p-5">
      <div>
        <label className="label" htmlFor="ret-order">Order</label>
        <select id="ret-order" className="input" value={orderId} onChange={(e) => setOrderId(e.target.value)}>
          {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="ret-reason">Reason</label>
        <select id="ret-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
          {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="ret-desc">Tell us more</label>
        <textarea id="ret-desc" rows={3} className="input resize-none" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <button disabled={busy} className="btn-primary btn-sm">{busy ? 'Sending…' : 'Submit Request'}</button>
    </form>
  );
}
