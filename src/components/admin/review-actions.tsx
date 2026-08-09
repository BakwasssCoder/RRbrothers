'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X, Star, Trash2 } from 'lucide-react';
import { setReviewStatus, deleteRow } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';

export function ReviewActions({ review }: { review: any }) {
  const [busy, setBusy] = useState(false);
  const { push } = useToast();
  const router = useRouter();

  async function run(fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    push(res.ok ? msg : (res.error ?? 'Failed'), res.ok ? 'ok' : 'error');
    router.refresh();
  }

  return (
    <div className="flex items-center gap-1">
      <button disabled={busy} aria-label="Approve" title="Approve" className="p-2 text-smoke hover:text-brass"
        onClick={() => run(() => setReviewStatus(review.id, 'approved'), 'Approved')}><Check size={14} /></button>
      <button disabled={busy} aria-label="Reject" title="Reject" className="p-2 text-smoke hover:text-oxblood-600"
        onClick={() => run(() => setReviewStatus(review.id, 'rejected'), 'Rejected')}><X size={14} /></button>
      <button disabled={busy} aria-label="Feature" title="Feature on homepage"
        className={`p-2 hover:text-brass ${review.is_featured ? 'text-brass' : 'text-smoke'}`}
        onClick={() => run(() => setReviewStatus(review.id, 'approved', !review.is_featured), 'Updated')}>
        <Star size={14} className={review.is_featured ? 'fill-brass' : ''} />
      </button>
      <button disabled={busy} aria-label="Delete" className="p-2 text-smoke hover:text-oxblood-600"
        onClick={() => { if (confirm('Delete this review?')) run(() => deleteRow('reviews', review.id), 'Deleted'); }}>
        <Trash2 size={14} />
      </button>
    </div>
  );
}
