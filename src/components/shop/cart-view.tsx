'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Minus, Plus, Trash2, Heart, Tag, X } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '@/components/providers/cart-provider';
import { useWishlist } from '@/components/providers/wishlist-provider';
import { useToast } from '@/components/ui/toast';
import { EmptyState } from '@/components/ui/empty-state';
import { formatPrice } from '@/lib/utils';
import { computeTotals } from '@/lib/pricing';
import type { SiteSettings } from '@/lib/types';

export function CartView({ settings }: { settings: SiteSettings }) {
  const { lines, subtotal, mrpTotal, setQty, remove, hydrated } = useCart();
  const { toggle } = useWishlist();
  const { push } = useToast();
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!hydrated) return <div className="skeleton mt-10 h-64 w-full" />;

  if (!lines.length) {
    return <EmptyState title="Your bag is empty."
      copy="Nothing chosen yet. The archive is open — start with the watches."
      ctaLabel="Start Exploring" ctaUrl="/shop" />;
  }

  async function applyCoupon() {
    if (!code.trim()) return;
    setBusy(true);
    const res = await fetch('/api/coupon', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code.trim(), subtotal }),
    });
    const json = await res.json();
    setBusy(false);
    if (!json.valid) { push(json.error ?? 'Invalid coupon', 'error'); return; }
    setApplied({ code: json.code, discount: json.discount });
    push(`${json.code} applied — ${formatPrice(json.discount)} off`);
  }

  const totals = computeTotals(subtotal, mrpTotal, settings, { discount: applied?.discount ?? 0 });

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-16">
      <div>
        {lines.map((l) => (
          <div key={l.key} className="flex gap-4 border-b border-bone/10 py-6 first:border-t first:border-bone/10 md:gap-6">
            <Link href={l.href ?? `/product/${l.slug}`} className="relative h-32 w-24 shrink-0 overflow-hidden border border-bone/15 bg-ink-800 md:h-40 md:w-32">
              {l.image && <Image src={l.image} alt={l.name} fill sizes="128px" className="object-cover" />}
            </Link>
            <div className="flex flex-1 flex-col">
              <Link href={l.href ?? `/product/${l.slug}`} className="font-display text-base uppercase leading-tight tracking-tight hover:text-brass md:text-lg">
                {l.name}
              </Link>
              {l.variantName && <p className="mt-1 font-mono text-[10px] uppercase tracking-wideish text-smoke">{l.variantName}</p>}
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-lg text-brass">{formatPrice(l.price)}</span>
                {l.mrp && l.mrp > l.price && <span className="font-mono text-xs text-smoke line-through">{formatPrice(l.mrp)}</span>}
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
                <div className="flex items-center border border-bone/25">
                  <button onClick={() => setQty(l.key, l.quantity - 1)} aria-label="Decrease quantity" className="px-3 py-2 hover:text-brass"><Minus size={12} /></button>
                  <span className="min-w-8 text-center font-mono text-xs">{l.quantity}</span>
                  <button onClick={() => setQty(l.key, l.quantity + 1)} aria-label="Increase quantity" className="px-3 py-2 hover:text-brass"><Plus size={12} /></button>
                </div>
                {l.productId && (
                  <button onClick={() => { toggle(l.productId!); remove(l.key); push('Moved to wishlist'); }}
                    className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wideish text-smoke hover:text-brass">
                    <Heart size={12} /> Move to wishlist
                  </button>
                )}
                <button onClick={() => remove(l.key)} aria-label={`Remove ${l.name}`}
                  className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wideish text-smoke hover:text-oxblood-600">
                  <Trash2 size={12} /> Remove
                </button>
              </div>
            </div>
            <div className="hidden text-right md:block">
              <p className="font-display text-lg">{formatPrice(l.price * l.quantity)}</p>
            </div>
          </div>
        ))}
        <Link href="/shop" className="mt-8 inline-block font-mono text-[10px] uppercase tracking-wideish text-brass">← Continue shopping</Link>
      </div>

      <aside className="lg:sticky lg:top-24 lg:h-fit">
        <div className="panel-hard bg-ink-800 p-6">
          <h2 className="font-display text-lg uppercase tracking-wideish">Order Summary</h2>

          <div className="mt-5">
            <label htmlFor="coupon" className="label">Coupon code</label>
            {applied ? (
              <div className="flex items-center justify-between border border-brass bg-brass/10 px-3 py-2.5">
                <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wideish text-brass">
                  <Tag size={12} />{applied.code}
                </span>
                <button onClick={() => { setApplied(null); setCode(''); }} aria-label="Remove coupon"><X size={13} /></button>
              </div>
            ) : (
              <div className="flex">
                <input id="coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="RR10" className="input border-r-0" />
                <button onClick={applyCoupon} disabled={busy}
                  className="border border-bone/25 border-l-0 px-4 font-mono text-[10px] uppercase tracking-wideish hover:border-brass hover:text-brass">
                  {busy ? '…' : 'Apply'}
                </button>
              </div>
            )}
          </div>

          <dl className="mt-6 space-y-2.5">
            <Row label="Subtotal" value={formatPrice(totals.subtotal)} />
            {totals.discount > 0 && <Row label={`Discount (${applied?.code})`} value={`− ${formatPrice(totals.discount)}`} accent />}
            <Row label="Shipping" value={totals.shipping === 0 ? 'FREE' : formatPrice(totals.shipping)} />
            {totals.savings > 0 && <Row label="You save" value={formatPrice(totals.savings)} accent />}
          </dl>

          <div className="my-4 rule" />
          <div className="flex items-baseline justify-between">
            <span className="font-display uppercase tracking-wideish">Total</span>
            <span className="font-display text-2xl text-brass">{formatPrice(totals.total)}</span>
          </div>

          <Link href={applied ? `/checkout?coupon=${applied.code}` : '/checkout'} className="btn-primary mt-6 w-full">
            Proceed to Checkout
          </Link>
          <p className="mt-3 text-center font-mono text-[9px] uppercase tracking-wideish text-smoke">
            Secure checkout · Guest checkout available
          </p>
        </div>
      </aside>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="font-mono text-[11px] uppercase tracking-wideish text-smoke">{label}</dt>
      <dd className={`font-mono text-xs ${accent ? 'text-brass' : 'text-bone'}`}>{value}</dd>
    </div>
  );
}
