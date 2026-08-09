'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { adjustStock } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';

const REASONS = ['purchase', 'correction', 'damage', 'return', 'initial'];

export function StockAdjuster({ productId, variantId, current }: {
  productId: string; variantId: string | null; current: number;
}) {
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState('purchase');
  const [busy, setBusy] = useState(false);
  const { push } = useToast();
  const router = useRouter();

  async function apply() {
    const d = Number(delta);
    if (!d) { push('Enter a positive or negative number', 'error'); return; }
    setBusy(true);
    const res = await adjustStock(productId, variantId, d, reason, `Manual adjustment (was ${current})`);
    setBusy(false);
    if (!res.ok) { push(res.error ?? 'Failed', 'error'); return; }
    setDelta(''); push('Stock adjusted'); router.refresh();
  }

  return (
    <div className="flex items-center gap-1">
      <label className="sr-only" htmlFor={`d-${productId}-${variantId}`}>Adjustment</label>
      <input id={`d-${productId}-${variantId}`} value={delta} onChange={(e) => setDelta(e.target.value)}
        placeholder="+10" className="w-16 border border-bone/20 bg-ink px-2 py-1.5 font-mono text-[11px] focus:border-brass focus:outline-none" />
      <label className="sr-only" htmlFor={`r-${productId}-${variantId}`}>Reason</label>
      <select id={`r-${productId}-${variantId}`} value={reason} onChange={(e) => setReason(e.target.value)}
        className="border border-bone/20 bg-ink px-1.5 py-1.5 font-mono text-[9px] uppercase">
        {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
      </select>
      <button onClick={apply} disabled={busy} aria-label="Apply adjustment" className="border border-brass bg-brass p-1.5 text-ink disabled:opacity-40">
        <Check size={12} />
      </button>
    </div>
  );
}
