import Link from 'next/link';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/server';
import { formatPrice, formatDate, orderStatusLabel } from '@/lib/utils';
import { EmptyState } from '@/components/ui/empty-state';

export default async function OrdersPage() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: orders } = await sb.from('orders')
    .select('*, items:order_items(id,name,image_url,quantity,variant_name)')
    .eq('user_id', user!.id).order('placed_at', { ascending: false });

  if (!orders?.length) {
    return <EmptyState title="No orders yet." copy="When you order something, it'll show up here."
      ctaLabel="Browse the Archive" ctaUrl="/shop" />;
  }

  return (
    <div className="space-y-5">
      {orders.map((o: any) => (
        <article key={o.id} className="panel p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-bone/10 pb-4">
            <div>
              <Link href={`/order/${o.order_number}`} className="font-display text-lg tracking-tight hover:text-brass">
                {o.order_number}
              </Link>
              <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{formatDate(o.placed_at)}</p>
            </div>
            <div className="text-right">
              <span className="badge border-brass text-brass">{orderStatusLabel(o.status)}</span>
              <p className="mt-1.5 font-display text-lg">{formatPrice(o.total)}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            {o.items.map((it: any) => (
              <div key={it.id} className="flex items-center gap-3">
                <span className="relative h-16 w-13 overflow-hidden border border-bone/15 bg-ink-800" style={{ width: 52 }}>
                  {it.image_url && <Image src={it.image_url} alt="" fill sizes="52px" className="object-cover" />}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wideish text-smoke">
                  {it.name} × {it.quantity}
                </span>
              </div>
            ))}
          </div>
          <Link href={`/order/${o.order_number}`} className="mt-4 inline-block font-mono text-[10px] uppercase tracking-wideish text-brass">
            Track this order →
          </Link>
        </article>
      ))}
    </div>
  );
}
