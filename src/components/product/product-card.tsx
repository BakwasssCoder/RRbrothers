'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, Plus, Eye } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '@/lib/types';
import { cn, effectivePrice, attrLabel } from '@/lib/utils';
import { Price } from '@/components/ui/price';
import { Stars } from '@/components/ui/stars';
import { useWishlist } from '@/components/providers/wishlist-provider';
import { useCart } from '@/components/providers/cart-provider';
import { QuickView } from './quick-view';

/** Which attribute gets the one-line billing on the card, per category kind. */
const CARD_ATTR: Record<string, string> = {
  watch: 'movement',
  perfume: 'fragrance_family',
  attar: 'fragrance_family',
  eyewear: 'frame_shape',
  accessory: 'material',
};

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const [quick, setQuick] = useState(false);
  const { has, toggle } = useWishlist();
  const { add } = useCart();

  const imgs = [...(product.images ?? [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order
  );
  const price = effectivePrice(product);
  const kind = product.category?.kind ?? 'generic';
  const attrKey = CARD_ATTR[kind];
  const attrValue = attrKey ? product.attributes?.[attrKey] : null;

  const stock = product.track_inventory
    ? (product.inventory ?? []).reduce((s, r) => s + Math.max(r.stock - r.reserved, 0), 0)
    : 999;
  const soldOut = stock <= 0;
  const hasVariants = (product.variants ?? []).filter((v) => v.is_active).length > 0;
  const wished = has(product.id);

  function quickAdd(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    if (soldOut) return;
    if (hasVariants) { setQuick(true); return; }
    add({
      productId: product.id, variantId: null, slug: product.slug, name: product.name,
      image: imgs[0]?.url ?? null, price, mrp: product.mrp, quantity: 1, maxStock: stock,
    });
  }

  return (
    <>
      <article className="group relative">
        <Link href={`/product/${product.slug}`} className="block">
          <div className="relative aspect-[4/5] overflow-hidden border border-bone/10 bg-ink-800">
            {imgs[0] ? (
              <Image
                src={imgs[0].url} alt={imgs[0].alt ?? product.name} fill priority={priority}
                sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
                className={cn('object-cover transition-all duration-700 group-hover:scale-105',
                  soldOut && 'opacity-40 grayscale')} />
            ) : (
              <div className="flex h-full items-center justify-center bg-halftone bg-halftone">
                <span className="font-mono text-[10px] uppercase tracking-ultra text-smoke">No image</span>
              </div>
            )}

            {/* second image on hover */}
            {imgs[1] && !soldOut && (
              <Image src={imgs[1].url} alt="" fill sizes="(max-width:640px) 50vw, 25vw"
                className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            )}

            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
              <div className="flex flex-col gap-1.5">
                {soldOut && <span className="badge-out">Sold Out</span>}
                {!soldOut && product.is_limited && <span className="badge border-brass bg-brass text-ink">Limited</span>}
                {!soldOut && product.is_new_arrival && <span className="badge-new">New</span>}
                {!soldOut && product.sale_price && <span className="badge-sale">Sale</span>}
              </div>
              <button
                onClick={(e) => { e.preventDefault(); toggle(product.id); }}
                aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={wished}
                className="pointer-events-auto border border-bone/20 bg-ink/70 p-2 backdrop-blur-sm transition-colors hover:border-brass">
                <Heart size={14} className={wished ? 'fill-brass text-brass' : 'text-bone'} />
              </button>
            </div>

            {!soldOut && (
              <div className="absolute inset-x-0 bottom-0 flex translate-y-full gap-px opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                <button onClick={quickAdd}
                  className="flex flex-1 items-center justify-center gap-1.5 bg-bone py-3 font-mono text-[10px] uppercase tracking-wideish text-ink hover:bg-brass">
                  <Plus size={12} />{hasVariants ? 'Select Option' : 'Quick Add'}
                </button>
                <button onClick={(e) => { e.preventDefault(); setQuick(true); }} aria-label="Quick view"
                  className="bg-ink px-3.5 text-bone hover:text-brass">
                  <Eye size={14} />
                </button>
              </div>
            )}

            {!soldOut && stock > 0 && stock <= product.low_stock_threshold && (
              <span className="absolute bottom-2.5 left-2.5 bg-oxblood px-2 py-1 font-mono text-[9px] uppercase tracking-wideish text-bone group-hover:opacity-0">
                Only {stock} left
              </span>
            )}
          </div>
        </Link>

        <div className="pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[9px] uppercase tracking-ultra text-brass">
              {product.category?.name ?? '—'}
            </span>
            {product.rating_count > 0 && <Stars value={product.rating_avg} count={product.rating_count} />}
          </div>
          <Link href={`/product/${product.slug}`}
            className="mt-1.5 block font-display text-sm uppercase leading-tight tracking-tight text-bone hover:text-brass md:text-base">
            {product.name}
          </Link>
          {attrValue != null && attrValue !== '' && (
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wideish text-smoke">{attrLabel(attrValue)}</p>
          )}
          <Price className="mt-2" price={price} mrp={product.mrp} size="sm" />
        </div>
      </article>

      {quick && <QuickView product={product} onClose={() => setQuick(false)} />}
    </>
  );
}
