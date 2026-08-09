'use client';
import Image from 'next/image';
import Link from 'next/link';
import { X, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/providers/cart-provider';
import { formatPrice } from '@/lib/utils';
import type { SiteSettings } from '@/lib/types';
import { useEffect } from 'react';

export function CartDrawer({ settings }: { settings: SiteSettings }) {
  const { isOpen, closeCart, lines, subtotal, mrpTotal, setQty, remove, count } = useCart();

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    const onEsc = (e: KeyboardEvent) => e.key === 'Escape' && closeCart();
    window.addEventListener('keydown', onEsc);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onEsc); };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const savings = Math.max(mrpTotal - subtotal, 0);
  const shipping = subtotal === 0 ? 0 : subtotal >= settings.free_shipping_threshold ? 0 : settings.shipping_fee;
  const remaining = Math.max(settings.free_shipping_threshold - subtotal, 0);

  return (
    <div className="fixed inset-0 z-[120]" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div className="absolute inset-0 bg-ink/80 backdrop-blur-sm" onClick={closeCart} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md animate-slide-in flex-col border-l border-bone/15 bg-ink-800">
        <header className="flex items-center justify-between border-b border-bone/10 px-5 py-4">
          <div>
            <h2 className="font-display text-lg tracking-tight">Your RR Bag</h2>
            <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{count} item{count === 1 ? '' : 's'}</p>
          </div>
          <button onClick={closeCart} aria-label="Close bag" className="p-2 hover:text-brass"><X size={20} /></button>
        </header>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <ShoppingBag size={40} className="mb-5 text-bone/20" />
            <h3 className="text-xl tracking-tight">Your bag is empty.</h3>
            <p className="mt-2 text-sm text-smoke">Nothing chosen yet. The vault is open.</p>
            <Link href="/shop" onClick={closeCart} className="btn-primary mt-7">Start Exploring</Link>
          </div>
        ) : (
          <>
            {remaining > 0 && (
              <div className="border-b border-bone/10 bg-ink px-5 py-3">
                <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">
                  Add <span className="text-brass">{formatPrice(remaining)}</span> more for free shipping
                </p>
                <div className="mt-2 h-0.5 w-full bg-bone/10">
                  <div className="h-full bg-brass transition-all"
                    style={{ width: `${Math.min((subtotal / settings.free_shipping_threshold) * 100, 100)}%` }} />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {lines.map((l) => (
                <div key={l.key} className="flex gap-4 border-b border-bone/10 py-4 last:border-0">
                  <Link href={l.href ?? `/product/${l.slug}`} onClick={closeCart} className="relative h-24 w-20 shrink-0 overflow-hidden border border-bone/15 bg-ink">
                    {l.image
                      ? <Image src={l.image} alt={l.name} fill sizes="80px" className="object-cover" />
                      : <div className="h-full w-full bg-ink-700" />}
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <Link href={l.href ?? `/product/${l.slug}`} onClick={closeCart} className="font-display text-sm uppercase leading-tight tracking-tight hover:text-brass">
                      {l.name}
                    </Link>
                    {l.variantName && <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wideish text-smoke">{l.variantName}</p>}
                    <p className="mt-1 font-display text-sm text-brass">{formatPrice(l.price)}</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center border border-bone/20">
                        <button onClick={() => setQty(l.key, l.quantity - 1)} aria-label="Decrease quantity" className="px-2.5 py-1.5 hover:text-brass"><Minus size={12} /></button>
                        <span className="min-w-8 text-center font-mono text-xs">{l.quantity}</span>
                        <button onClick={() => setQty(l.key, l.quantity + 1)} aria-label="Increase quantity" className="px-2.5 py-1.5 hover:text-brass"><Plus size={12} /></button>
                      </div>
                      <button onClick={() => remove(l.key)} aria-label={`Remove ${l.name}`} className="p-1.5 text-smoke hover:text-oxblood-600"><Trash2 size={14} /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <footer className="border-t border-bone/15 px-5 py-4">
              <Row label="Subtotal" value={formatPrice(subtotal)} />
              {savings > 0 && <Row label="You save" value={`− ${formatPrice(savings)}`} accent />}
              <Row label="Shipping" value={shipping === 0 ? 'FREE' : formatPrice(shipping)} />
              <div className="my-3 rule" />
              <div className="flex items-baseline justify-between">
                <span className="font-display uppercase tracking-wideish">Total</span>
                <span className="font-display text-xl text-brass">{formatPrice(subtotal + shipping)}</span>
              </div>
              <Link href="/checkout" onClick={closeCart} className="btn-primary mt-4 w-full">Proceed to Checkout</Link>
              <button onClick={closeCart} className="mt-2 w-full py-2 font-mono text-[10px] uppercase tracking-wideish text-smoke hover:text-bone">
                Continue Shopping
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between py-1">
      <span className="font-mono text-[11px] uppercase tracking-wideish text-smoke">{label}</span>
      <span className={`font-mono text-xs ${accent ? 'text-brass' : 'text-bone'}`}>{value}</span>
    </div>
  );
}
