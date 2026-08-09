'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, ShoppingBag, Zap, BellRing, Check } from 'lucide-react';
import type { Product } from '@/lib/types';
import { effectivePrice, titleCase, formatPrice } from '@/lib/utils';
import { Price } from '@/components/ui/price';
import { useCart } from '@/components/providers/cart-provider';
import { useWishlist } from '@/components/providers/wishlist-provider';
import { useToast } from '@/components/ui/toast';
import { createClient } from '@/lib/supabase/client';

export function BuyBox({ product }: { product: Product }) {
  const router = useRouter();
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const { push } = useToast();

  const variants = useMemo(
    () => (product.variants ?? []).filter((v) => v.is_active).sort((a, b) => a.sort_order - b.sort_order),
    [product.variants]
  );
  const [variantId, setVariantId] = useState<string | null>(variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notified, setNotified] = useState(false);

  const variant = variants.find((v) => v.id === variantId) ?? null;
  const price = variant?.sale_price ?? variant?.price ?? effectivePrice(product);
  const mrp = variant?.mrp ?? product.mrp;

  const row = (product.inventory ?? []).find((r) => r.variant_id === (variantId ?? null));
  const stock = product.track_inventory ? Math.max((row?.stock ?? 0) - (row?.reserved ?? 0), 0) : 999;
  const soldOut = stock <= 0;
  const low = !soldOut && stock <= product.low_stock_threshold;

  const image = variant?.image_url
    ?? [...(product.images ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary))[0]?.url
    ?? null;

  const line = {
    productId: product.id, variantId, slug: product.slug, name: product.name,
    variantName: variant?.name ?? null, image, price, mrp, quantity: qty, maxStock: stock,
  };

  const optionTypes = Array.from(new Set(variants.map((v) => v.option_type)));

  async function notifyMe() {
    if (!/^\S+@\S+\.\S+$/.test(notifyEmail)) { push('Enter a valid email', 'error'); return; }
    const sb = createClient();
    if (!sb) { push('Could not save. Try again.', 'error'); return; }
    const { error } = await sb.from('back_in_stock_requests')
      .insert({ product_id: product.id, variant_id: variantId, email: notifyEmail.toLowerCase() });
    if (error) { push('Could not save. Try again.', 'error'); return; }
    setNotified(true);
    push("We'll email you the moment it's back.");
  }

  return (
    <div className="lg:sticky lg:top-24">
      <Price price={price} mrp={mrp} size="lg" />
      <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wideish text-smoke">
        Inclusive of all taxes
      </p>

      {optionTypes.map((type) => (
        <fieldset key={type} className="mt-7">
          <legend className="label">{titleCase(type)}</legend>
          <div className="flex flex-wrap gap-2">
            {variants.filter((v) => v.option_type === type).map((v) => {
              const vRow = (product.inventory ?? []).find((r) => r.variant_id === v.id);
              const vStock = product.track_inventory ? Math.max((vRow?.stock ?? 0) - (vRow?.reserved ?? 0), 0) : 999;
              const out = vStock <= 0;
              return (
                <button key={v.id} onClick={() => { setVariantId(v.id); setQty(1); }}
                  aria-pressed={variantId === v.id} disabled={out}
                  className={`relative border px-4 py-2.5 font-mono text-[10px] uppercase tracking-wideish transition-colors
                    ${variantId === v.id ? 'border-brass bg-brass text-ink' : 'border-bone/25 text-bone hover:border-bone'}
                    ${out ? 'cursor-not-allowed opacity-40 line-through' : ''}`}>
                  {v.name}
                  {v.price != null && variantId !== v.id && (
                    <span className="ml-2 text-[9px] opacity-70">{formatPrice(v.sale_price ?? v.price)}</span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="mt-7 flex items-center gap-4">
        <div className="flex items-center border border-bone/25">
          <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity"
            disabled={soldOut} className="px-4 py-3 hover:text-brass disabled:opacity-30">−</button>
          <span className="min-w-10 text-center font-mono text-sm">{qty}</span>
          <button onClick={() => setQty((q) => Math.min(stock, q + 1))} aria-label="Increase quantity"
            disabled={soldOut || qty >= stock} className="px-4 py-3 hover:text-brass disabled:opacity-30">+</button>
        </div>
        {low && <span className="font-mono text-[10px] uppercase tracking-wideish text-oxblood-600">Only {stock} left</span>}
        {!low && !soldOut && <span className="font-mono text-[10px] uppercase tracking-wideish text-brass">In stock</span>}
      </div>

      {soldOut ? (
        <div className="mt-7 border border-bone/20 bg-ink-800 p-5">
          <p className="font-display text-lg uppercase tracking-tight">This one's gone.</p>
          <p className="mt-1 text-xs text-smoke">Leave your email — we'll tell you the moment it's back.</p>
          {notified ? (
            <p className="mt-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wideish text-brass">
              <Check size={14} /> You're on the list.
            </p>
          ) : (
            <div className="mt-4 flex">
              <label htmlFor="bis" className="sr-only">Email for back-in-stock alert</label>
              <input id="bis" type="email" value={notifyEmail} onChange={(e) => setNotifyEmail(e.target.value)}
                placeholder="your@email.com" className="input border-r-0" />
              <button onClick={notifyMe} className="flex items-center gap-2 border border-brass bg-brass px-4 font-mono text-[10px] uppercase tracking-wideish text-ink">
                <BellRing size={13} /> Notify me
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-7 space-y-2.5">
          <button onClick={() => add(line)} className="btn-primary w-full">
            <ShoppingBag size={15} /> Add to Bag
          </button>
          <button onClick={() => { add(line); router.push('/checkout'); }} className="btn-brass w-full">
            <Zap size={15} /> Buy It Now
          </button>
          <button onClick={() => toggle(product.id)} aria-pressed={has(product.id)} className="btn-ghost w-full">
            <Heart size={15} className={has(product.id) ? 'fill-brass text-brass' : ''} />
            {has(product.id) ? 'Saved' : 'Save to Wishlist'}
          </button>
        </div>
      )}
    </div>
  );
}
