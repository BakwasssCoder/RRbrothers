'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setReturnStatus } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';

const FLOW = ['requested', 'approved', 'pickup_scheduled', 'received', 'refunded', 'rejected'];

export function ReturnActions({ ret }: { ret: any }) {
  const [status, setStatus] = useState(ret.status);
  const [amount, setAmount] = useState(ret.refund_amount ?? '');
  const [busy, setBusy] = useState(false);
  const { push } = useToast();
  const router = useRouter();

  return (
    <div className="flex items-center gap-1">
      <label className="sr-only" htmlFor={`rst-${ret.id}`}>Status</label>
      <select id={`rst-${ret.id}`} value={status} onChange={(e) => setStatus(e.target.value)}
        className="border border-bone/20 bg-ink px-2 py-1.5 font-mono text-[9px] uppercase">
        {FLOW.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
      </select>
      <label className="sr-only" htmlFor={`ramt-${ret.id}`}>Refund amount</label>
      <input id={`ramt-${ret.id}`} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="₹"
        className="w-20 border border-bone/20 bg-ink px-2 py-1.5 font-mono text-[10px] focus:border-brass focus:outline-none" />
      <button disabled={busy} className="border border-brass bg-brass px-2.5 py-1.5 font-mono text-[9px] uppercase text-ink disabled:opacity-40"
        onClick={async () => {
          setBusy(true);
          const res = await setReturnStatus(ret.id, status, amount ? Number(amount) : undefined);
          setBusy(false);
          push(res.ok ? 'Return updated' : (res.error ?? 'Failed'), res.ok ? 'ok' : 'error');
          router.refresh();
        }}>Save</button>
    </div>
  );
}
