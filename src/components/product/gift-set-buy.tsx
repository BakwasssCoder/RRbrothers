'use client';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Zap } from 'lucide-react';
import type { GiftSet } from '@/lib/types';
import { useCart } from '@/components/providers/cart-provider';

export function GiftSetBuy({ giftSet }: { giftSet: GiftSet }) {
  const { add } = useCart();
  const router = useRouter();
  const soldOut = giftSet.stock <= 0;

  const line = {
    giftSetId: giftSet.id, slug: giftSet.slug, href: `/gifting/${giftSet.slug}`,
    name: giftSet.name, image: giftSet.cover_image_url,
    price: Number(giftSet.bundle_price), mrp: Number(giftSet.original_price),
    quantity: 1, maxStock: giftSet.stock,
  };

  if (soldOut) {
    return (
      <div className="border border-bone/20 bg-ink-800 p-5">
        <p className="font-display text-lg uppercase tracking-tight">This one's gone.</p>
        <p className="mt-1 text-xs text-smoke">This gift set is sold out for now.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {giftSet.stock <= 5 && (
        <p className="font-mono text-[10px] uppercase tracking-wideish text-oxblood-600">Only {giftSet.stock} sets left</p>
      )}
      <button onClick={() => add(line)} className="btn-primary w-full"><ShoppingBag size={15} /> Add to Bag</button>
      <button onClick={() => { add(line); router.push('/checkout'); }} className="btn-brass w-full"><Zap size={15} /> Buy It Now</button>
    </div>
  );
}
