'use client';
import Image from 'next/image';
import Link from 'next/link';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Product } from '@/lib/types';
import { effectivePrice, attrLabel, titleCase } from '@/lib/utils';
import { Price } from '@/components/ui/price';
import { useCart } from '@/components/providers/cart-provider';

export function QuickView({ product, onClose }: { product: Product; onClose: () => void }) {
  const { add } = useCart();
  const variants = (product.variants ?? []).filter((v) => v.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
  const [variantId, setVariantId] = useState<string | null>(variants[0]?.id ?? null);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [onClose]);

  const variant = variants.find((v) => v.id === variantId) ?? null;
  const price = variant?.sale_price ?? variant?.price ?? effectivePrice(product);
  const mrp = variant?.mrp ?? product.mrp;
  const img = variant?.image_url
    ?? [...(product.images ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary))[0]?.url
    ?? null;

  const stockRow = (product.inventory ?? []).find((r) => r.variant_id === (variantId ?? null));
  const stock = product.track_inventory ? Math.max((stockRow?.stock ?? 0) - (stockRow?.reserved ?? 0), 0) : 999;

  const specs = Object.entries(product.attributes ?? {}).slice(0, 5);

  return (
    <div className="fixed inset-0 z-[130] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={`Quick view: ${product.name}`}>
      <div className="absolute inset-0 bg-ink/85 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 max-h-[92vh] w-full max-w-3xl animate-fade-up overflow-y-auto border-2 border-bone/25 bg-ink-800 shadow-panel">
        <button onClick={onClose} aria-label="Close quick view" className="absolute right-3 top-3 z-20 border border-bone/20 bg-ink/70 p-2 hover:text-brass">
          <X size={16} />
        </button>
        <div className="grid md:grid-cols-2">
          <div className="relative aspect-square bg-ink">
            {img && <Image src={img} alt={product.name} fill sizes="(max-width:768px) 100vw, 384px" className="object-cover" />}
          </div>
          <div className="flex flex-col p-6 md:p-8">
            <span className="kicker mb-2">{product.category?.name}</span>
            <h2 className="text-2xl leading-tight tracking-tight">{product.name}</h2>
            {product.short_description && <p className="mt-2 text-sm text-smoke">{product.short_description}</p>}
            <Price className="mt-4" price={price} mrp={mrp} size="lg" />

            {variants.length > 0 && (
              <fieldset className="mt-5">
                <legend className="label">{titleCase(variants[0].option_type)}</legend>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v) => (
                    <button key={v.id} onClick={() => setVariantId(v.id)}
                      aria-pressed={variantId === v.id}
                      className={`border px-3.5 py-2 font-mono text-[10px] uppercase tracking-wideish transition-colors ${
                        variantId === v.id ? 'border-brass bg-brass text-ink' : 'border-bone/25 text-bone hover:border-bone'}`}>
                      {v.name}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {specs.length > 0 && (
              <dl className="mt-5 space-y-1.5 border-t border-bone/10 pt-4">
                {specs.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <dt className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{titleCase(k)}</dt>
                    <dd className="text-right font-mono text-[10px] uppercase tracking-wideish text-bone">{attrLabel(v)}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-auto space-y-2 pt-6">
              <button disabled={stock <= 0}
                onClick={() => {
                  add({
                    productId: product.id, variantId, slug: product.slug, name: product.name,
                    variantName: variant?.name ?? null, image: img, price, mrp, quantity: 1, maxStock: stock,
                  });
                  onClose();
                }}
                className="btn-primary w-full">
                {stock <= 0 ? "This One's Gone" : 'Add to Bag'}
              </button>
              <Link href={`/product/${product.slug}`} onClick={onClose} className="btn-ghost w-full">View Full Details</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
