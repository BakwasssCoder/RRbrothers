import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader, Card } from '@/components/admin/ui';
import { OrderControls } from '@/components/admin/order-controls';
import { formatPrice, formatDateTime, orderStatusLabel } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminOrderDetail({ params }: { params: { id: string } }) {
  const { db } = await requireAdmin();
  const { data: order } = await db.from('orders')
    .select('*, items:order_items(*), history:order_status_history(status,created_at,note)')
    .eq('id', params.id).maybeSingle();
  if (!order) notFound();

  return (
    <>
      <AdminHeader kicker="Sales" title={order.order_number}
        action={<Link href="/admin/orders" className="btn-ghost btn-sm"><ArrowLeft size={13} /> All orders</Link>} />

      <div className="grid gap-6 p-5 md:p-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Items</h2>
            {order.items.map((it: any) => (
              <div key={it.id} className="flex gap-3 border-b border-bone/10 py-3 last:border-0">
                <span className="relative h-16 w-13 shrink-0 overflow-hidden border border-bone/15 bg-ink" style={{ width: 52 }}>
                  {it.image_url && <Image src={it.image_url} alt="" fill sizes="52px" className="object-cover" />}
                </span>
                <div className="flex-1">
                  <p className="font-display text-sm uppercase tracking-tight">{it.name}</p>
                  <p className="font-mono text-[9px] uppercase tracking-wideish text-smoke">
                    {it.variant_name ?? '—'} · SKU {it.sku ?? '—'} · Qty {it.quantity}
                  </p>
                </div>
                <span className="font-mono text-[11px]">{formatPrice(it.line_total)}</span>
              </div>
            ))}
            <dl className="mt-5 space-y-1.5 border-t border-bone/10 pt-4">
              <Row label="Subtotal" value={formatPrice(order.subtotal)} />
              {order.discount_amount > 0 && <Row label={`Discount ${order.coupon_code ?? ''}`} value={`− ${formatPrice(order.discount_amount)}`} />}
              <Row label="Shipping" value={formatPrice(order.shipping_fee)} />
              {order.cod_fee > 0 && <Row label="COD fee" value={formatPrice(order.cod_fee)} />}
              <Row label="Total" value={formatPrice(order.total)} strong />
            </dl>
          </Card>

          <Card>
            <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Timeline</h2>
            <ol className="space-y-2">
              {(order.history ?? []).sort((a: any, b: any) => a.created_at.localeCompare(b.created_at)).map((h: any, i: number) => (
                <li key={i} className="flex items-center gap-3">
                  <span className="h-1.5 w-1.5 shrink-0 bg-brass" aria-hidden />
                  <span className="font-mono text-[10px] uppercase tracking-wideish">{orderStatusLabel(h.status)}</span>
                  <span className="ml-auto font-mono text-[9px] text-smoke">{formatDateTime(h.created_at)}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <h2 className="mb-3 font-mono text-[10px] uppercase tracking-ultra text-brass">Customer</h2>
            <p className="font-display text-sm uppercase tracking-tight">{order.customer_name}</p>
            <p className="mt-1 font-mono text-[10px] text-smoke">{order.email}</p>
            <p className="font-mono text-[10px] text-smoke">{order.phone}</p>
            <div className="mt-4 border-t border-bone/10 pt-3">
              <p className="font-mono text-[9px] uppercase tracking-ultra text-smoke">Shipping to</p>
              <p className="mt-1.5 text-xs leading-relaxed text-bone/80">
                {order.shipping_address.line1}{order.shipping_address.line2 ? `, ${order.shipping_address.line2}` : ''}<br />
                {order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.pincode}
              </p>
            </div>
            {order.customer_note && (
              <p className="mt-4 border-t border-bone/10 pt-3 text-xs italic text-smoke">“{order.customer_note}”</p>
            )}
          </Card>

          <OrderControls order={order} />
        </aside>
      </div>
    </>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{label}</dt>
      <dd className={strong ? 'font-display text-base text-brass' : 'font-mono text-[11px]'}>{value}</dd>
    </div>
  );
}
