'use client';
import { useState } from 'react';
import { Star } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/toast';

export function ReviewForm({ productId }: { productId: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const { push } = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const sb = createClient();
    if (!sb) { push('Reviews are unavailable right now.', 'error'); setBusy(false); return; }
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { push('Please sign in to leave a review.', 'error'); setBusy(false); return; }
    const { error } = await sb.from('reviews').insert({
      product_id: productId, user_id: user.id, author_name: name || user.email?.split('@')[0] || 'Customer',
      rating, title: title || null, body: body || null,
    });
    setBusy(false);
    if (error) { push('Could not submit review.', 'error'); return; }
    push('Thanks — your review is awaiting approval.');
    setOpen(false); setTitle(''); setBody('');
  }

  if (!open) {
    return <button onClick={() => setOpen(true)} className="btn-ghost btn-sm">Write a Review</button>;
  }

  return (
    <form onSubmit={submit} className="panel mt-6 space-y-4 p-5">
      <div>
        <span className="label">Your rating</span>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" onClick={() => setRating(i)} aria-label={`${i} star${i > 1 ? 's' : ''}`}>
              <Star size={20} className={i <= rating ? 'fill-brass text-brass' : 'text-bone/25'} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="rv-name">Name</label>
        <input id="rv-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="How should we credit you?" />
      </div>
      <div>
        <label className="label" htmlFor="rv-title">Title</label>
        <input id="rv-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="rv-body">Review</label>
        <textarea id="rv-body" rows={4} className="input resize-none" value={body} onChange={(e) => setBody(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="btn-primary btn-sm">{busy ? 'Sending…' : 'Submit Review'}</button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">Cancel</button>
      </div>
    </form>
  );
}
