import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { Gift } from 'lucide-react';
import { getGiftSets, getProducts } from '@/lib/queries';
import { ProductCard } from '@/components/product/product-card';
import { formatPrice, discountPercent } from '@/lib/utils';
import { SectionHead } from '@/components/ui/section-head';

export const metadata: Metadata = {
  title: 'The Gift Edit',
  description: 'Curated gift sets and gifting ideas from RR BROTHERS — watches, fragrance, attar and accessories, boxed and ready.',
  alternates: { canonical: '/gifting' },
};
export const revalidate = 120;

const OCCASIONS = [
  { label: 'For Him', href: '/shop?a_gender=Men' },
  { label: 'For Her', href: '/shop?a_gender=Women' },
  { label: 'Under ₹999', href: '/shop?price=0-999' },
  { label: 'Under ₹1,999', href: '/shop?price=999-1999' },
  { label: 'Under ₹2,999', href: '/shop?price=1999-2999' },
  { label: 'Premium Gifts', href: '/shop?price=4999-99999' },
  { label: 'Birthday', href: '/shop?sort=popular' },
  { label: 'Anniversary', href: '/c/fragrance' },
  { label: 'Wedding', href: '/c/attar' },
  { label: 'Festival', href: '/c/watches' },
];

export default async function GiftingPage() {
  const [sets, { products }] = await Promise.all([getGiftSets(12), getProducts({ featured: true, limit: 8 })]);

  return (
    <div>
      <section className="relative border-b border-bone/10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_30%,rgba(201,162,39,0.15),transparent_60%)]" />
        <div className="container-x relative py-16 md:py-24">
          <span className="kicker mb-4"><span className="h-px w-8 bg-brass" aria-hidden />THE GIFT EDIT</span>
          <h1 className="text-5xl leading-[0.9] tracking-tight md:text-8xl">Give Something<br />They Keep</h1>
          <p className="mt-5 max-w-lg font-serif text-lg italic text-bone/75">
            Boxed, wrapped and chosen with more thought than a gift card.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {OCCASIONS.map((o) => (
              <Link key={o.label} href={o.href}
                className="border border-bone/25 px-4 py-2 font-mono text-[10px] uppercase tracking-wideish hover:border-brass hover:text-brass">
                {o.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <SectionHead kicker="Curated bundles" title="Gift Sets"
          subtitle="Pairs and trios that make sense together — priced below the sum of their parts." />
        {sets.length === 0 ? (
          <p className="text-sm text-smoke">No gift sets published yet.</p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {sets.map((g) => {
              const off = discountPercent(g.original_price, g.bundle_price);
              return (
                <Link key={g.id} href={`/gifting/${g.slug}`} className="group panel-hard bg-ink-800">
                  <div className="relative aspect-[5/4] overflow-hidden bg-ink">
                    {g.cover_image_url ? (
                      <Image src={g.cover_image_url} alt={g.name} fill sizes="(max-width:768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-halftone bg-halftone">
                        <Gift size={40} className="text-brass/50" />
                      </div>
                    )}
                    {off > 0 && <span className="badge-sale absolute left-3 top-3">Save {off}%</span>}
                    {g.stock <= 0 && <span className="badge-out absolute right-3 top-3">Sold out</span>}
                  </div>
                  <div className="p-5">
                    <h2 className="text-xl tracking-tight group-hover:text-brass">{g.name}</h2>
                    {g.description && <p className="mt-2 line-clamp-2 text-sm text-smoke">{g.description}</p>}
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="font-display text-xl text-brass">{formatPrice(g.bundle_price)}</span>
                      <span className="font-mono text-xs text-smoke line-through">{formatPrice(g.original_price)}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {products.length > 0 && (
        <section className="container-x pb-20">
          <SectionHead kicker="Also great to give" title="Gift-worthy singles" ctaLabel="Shop everything" ctaUrl="/shop" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
