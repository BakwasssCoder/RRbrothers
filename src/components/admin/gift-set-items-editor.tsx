'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Package, X, Plus, Trash2 } from 'lucide-react';
import { setGiftSetItems } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';

export function GiftSetItemsEditor({ giftSet, products }: {
  giftSet: any; products: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<{ product_id: string; quantity: number }[]>(
    () => (giftSet.items ?? []).map((i: any) => ({ product_id: i.product_id, quantity: i.quantity }))
  );
  const [busy, setBusy] = useState(false);
  const { push } = useToast();
  const router = useRouter();

  async function save() {
    setBusy(true);
    const res = await setGiftSetItems(giftSet.id, items.filter((i) => i.product_id));
    setBusy(false);
    if (!res.ok) { push(res.error ?? 'Could not save', 'error'); return; }
    push('Bundle contents updated'); setOpen(false); router.refresh();
  }

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Edit bundle contents" title="Bundle contents"
        className="p-2 text-smoke hover:text-brass"><Package size={14} /></button>

      {open && (
        <div className="fixed inset-0 z-[135] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-ink/85" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-lg border-2 border-bone/25 bg-ink-800">
            <header className="flex items-center justify-between border-b border-bone/15 px-5 py-3">
              <h2 className="font-display uppercase tracking-wideish">{giftSet.name} · Contents</h2>
              <button onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button>
            </header>
            <div className="max-h-[60vh] space-y-2 overflow-y-auto p-5">
              {items.map((it, i) => (
                <div key={i} className="flex gap-2">
                  <select className="input" value={it.product_id}
                    onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, product_id: e.target.value } : x))}>
                    <option value="">Select a product</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <input type="number" min={1} className="input w-20" value={it.quantity}
                    onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, quantity: Number(e.target.value) } : x))} />
                  <button onClick={() => setItems(items.filter((_, j) => j !== i))} aria-label="Remove"
                    className="p-2 text-smoke hover:text-oxblood-600"><Trash2 size={14} /></button>
                </div>
              ))}
              <button onClick={() => setItems([...items, { product_id: '', quantity: 1 }])} className="btn-ghost btn-sm">
                <Plus size={12} /> Add product
              </button>
            </div>
            <footer className="flex justify-end gap-2 border-t border-bone/15 px-5 py-3">
              <button onClick={() => setOpen(false)} className="btn-ghost btn-sm">Cancel</button>
              <button onClick={save} disabled={busy} className="btn-brass btn-sm">{busy ? 'Saving…' : 'Save'}</button>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}
