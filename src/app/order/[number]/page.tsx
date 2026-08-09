import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { CheckCircle2, Package, Truck, Home, MapPin, Copy } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { formatPrice, formatDate, orderStatusLabel, ORDER_FLOW, cn } from '@/lib/utils';
import type { Order, OrderItem } from '@/lib/types';

export const metadata: Metadata = { title: 'Order', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function OrderPage({ params, searchParams }: {
  params: { number: string };
  searchParams: { placed?: string; e?: string; payment?: string };
}) {
  const admin = createAdminClient();
  const { data } = await admin.from('orders')
    .select('*, items:order_items(*), history:order_status_history(status,created_at)')
    .eq('order_number', params.number.toUpperCase()).maybeSingle();

  if (!data) notFound();
  const order = data as Order & { items: OrderItem[]; history: { status: string; created_at: string }[] };

  // Guests must prove ownership with the email used at checkout.
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  const owns = user && order.user_id === user.id;
  const emailMatches = searchParams.e && searchParams.e.toLowerCase() === order.email.toLowerCase();
  if (!owns && !emailMatches) {
    return (
      <div className="container-x flex min-h-[60vh] flex-col items-center justify-center text-center">
        <span className="kicker mb-4">Restricted</span>
        <h1 className="text-3xl tracking-tight md:text-5xl">Verify this order</h1>
        <p className="mt-3 max-w-sm text-sm text-smoke">
          For your privacy, enter the email used at checkout to view order {order.order_number}.
        </p>
        <form action={`/order/${order.order_number}`} className="mt-8 flex w-full max-w-sm">
          <label htmlFor="e" className="sr-only">Email</label>
          <input id="e" name="e" type="email" required placeholder="your@email.com" className="input border-r-0" />
          <button className="border border-brass bg-brass px-5 font-mono text-[10px] uppercase tracking-wideish text-ink">View</button>
        </form>
      </div>
    );
  }

  const cancelled = ['cancelled', 'returned', 'refunded'].includes(order.status);
  const currentIdx = ORDER_FLOW.indexOf(order.status as any);

  return (
    <div className="container-x py-10 md:py-16">
      {searchParams.placed === '1' && (
        <div className="mb-10 border-2 border-brass bg-brass/10 p-6 text-center md:p-10">
          <CheckCircle2 size={36} className="mx-auto mb-4 text-brass" />
          <h1 className="text-3xl tracking-tight md:text-5xl">Order Confirmed.</h1>
          <p className="mt-3 text-sm text-smoke">
            Thanks, {order.customer_name.split(' ')[0]}. We've emailed the receipt to {order.email}.
          </p>
          {searchParams.payment === 'pending' && (
            <p className="mt-3 font-mono text-[10px] uppercase tracking-wideish text-oxblood-600">
              Payment is still pending — we'll confirm once it clears.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-bone/15 pb-5">
        <div>
          <span className="kicker mb-2">Order</span>
          <h2 className="font-display text-3xl tracking-tight md:text-4xl">{order.order_number}</h2>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-wideish text-smoke">
            Placed {formatDate(order.placed_at)} · {order.items.length} item{order.items.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="text-right">
          <span className={cn('badge', cancelled ? 'border-oxblood text-oxblood-600' : 'border-brass text-brass')}>
            {orderStatusLabel(order.status)}
          </span>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-wideish text-smoke">
            Payment: {orderStatusLabel(order.payment_status)}
          </p>
        </div>
      </div>

      {!cancelled && (
        <section className="my-10">
          <h3 className="mb-6 font-mono text-[10px] uppercase tracking-ultra text-brass">Tracking</h3>
          <ol className="grid gap-4 md:grid-cols-7">
            {ORDER_FLOW.map((s, i) => {
              const done = i <= currentIdx;
              const Icon = i >= 4 ? (i === 6 ? Home : Truck) : Package;
              return (
                <li key={s} className="flex items-center gap-3 md:flex-col md:text-center">
                  <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center border',
                    done ? 'border-brass bg-brass text-ink' : 'border-bone/20 text-smoke')}>
                    <Icon size={15} />
                  </span>
                  <span className={cn('font-mono text-[9px] uppercase tracking-wideish', done ? 'text-bone' : 'text-smoke')}>
                    {orderStatusLabel(s)}
                  </span>
                </li>
              );
            })}
          </ol>
          {order.tracking_number && (
            <div className="mt-6 border border-bone/15 bg-ink-800 p-4">
              <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">
                {order.courier_name ?? 'Courier'} · AWB {order.tracking_number}
              </p>
              {order.tracking_url && (
                <a href={order.tracking_url} target="_blank" rel="noopener noreferrer"
                  className="mt-2 inline-block font-mono text-[10px] uppercase tracking-wideish text-brass">
                  Track with courier →
                </a>
              )}
            </div>
          )}
          {order.estimated_delivery && (
            <p className="mt-4 font-mono text-[10px] uppercase tracking-wideish text-smoke">
              Estimated delivery · {formatDate(order.estimated_delivery)}
            </p>
          )}
        </section>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <section>
          <h3 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Items</h3>
          {order.items.map((it) => (
            <div key={it.id} className="flex gap-4 border-b border-bone/10 py-4">
              <span className="relative h-24 w-20 shrink-0 overflow-hidden border border-bone/15 bg-ink-800">
                {it.image_url && <Image src={it.image_url} alt="" fill sizes="80px" className="object-cover" />}
              </span>
              <div className="flex-1">
                <p className="font-display text-sm uppercase tracking-tight">{it.name}</p>
                {it.variant_name && <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{it.variant_name}</p>}
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wideish text-smoke">Qty {it.quantity}</p>
              </div>
              <span className="font-display text-sm">{formatPrice(it.line_total)}</span>
            </div>
          ))}
        </section>

        <aside className="space-y-6">
          <div className="panel p-5">
            <h3 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Summary</h3>
            <dl className="space-y-2">
              <Row label="Subtotal" value={formatPrice(order.subtotal)} />
              {order.discount_amount > 0 && <Row label={`Discount ${order.coupon_code ? `(${order.coupon_code})` : ''}`} value={`− ${formatPrice(order.discount_amount)}`} accent />}
              <Row label="Shipping" value={order.shipping_fee === 0 ? 'FREE' : formatPrice(order.shipping_fee)} />
              {order.cod_fee > 0 && <Row label="COD fee" value={formatPrice(order.cod_fee)} />}
            </dl>
            <div className="my-3 rule" />
            <div className="flex items-baseline justify-between">
              <span className="font-display uppercase tracking-wideish">Total</span>
              <span className="font-display text-xl text-brass">{formatPrice(order.total)}</span>
            </div>
          </div>

          <div className="panel p-5">
            <h3 className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-ultra text-brass">
              <MapPin size={12} /> Shipping address
            </h3>
            <p className="text-sm">{order.shipping_address.full_name}</p>
            <p className="mt-1 text-xs leading-relaxed text-smoke">
              {order.shipping_address.line1}{order.shipping_address.line2 ? `, ${order.shipping_address.line2}` : ''}<br />
              {order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.pincode}<br />
              {order.shipping_address.phone}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Link href="/shop" className="btn-ghost">Continue Shopping</Link>
            <Link href="/account/orders" className="btn-ghost">My Orders</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{label}</dt>
      <dd className={`font-mono text-xs ${accent ? 'text-brass' : 'text-bone'}`}>{value}</dd>
    </div>
  );
}
