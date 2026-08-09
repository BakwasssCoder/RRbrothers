'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Copy, Trash2, Eye, Pencil } from 'lucide-react';
import { deleteRow, duplicateProduct } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';

export function ProductRowActions({ id, slug }: { id: string; slug: string }) {
  const router = useRouter();
  const { push } = useToast();
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex items-center justify-end gap-1">
      <Link href={`/product/${slug}`} target="_blank" aria-label="View on store" className="p-2 text-smoke hover:text-brass"><Eye size={14} /></Link>
      <Link href={`/admin/products/${id}`} aria-label="Edit" className="p-2 text-smoke hover:text-brass"><Pencil size={14} /></Link>
      <button disabled={busy} aria-label="Duplicate" className="p-2 text-smoke hover:text-brass"
        onClick={async () => {
          setBusy(true);
          const r = await duplicateProduct(id);
          setBusy(false);
          if (r.ok) { push('Duplicated as draft'); router.push(`/admin/products/${r.id}`); }
          else push(r.error ?? 'Could not duplicate', 'error');
        }}><Copy size={14} /></button>
      <button disabled={busy} aria-label="Delete" className="p-2 text-smoke hover:text-oxblood-600"
        onClick={async () => {
          if (!confirm('Delete this product permanently? Orders keep their own snapshot.')) return;
          setBusy(true);
          const r = await deleteRow('products', id);
          setBusy(false);
          if (r.ok) { push('Product deleted'); router.refresh(); } else push(r.error ?? 'Could not delete', 'error');
        }}><Trash2 size={14} /></button>
    </div>
  );
}
