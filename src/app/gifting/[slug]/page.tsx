import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Gift } from 'lucide-react';
import { getGiftSetBySlug } from '@/lib/queries';
import { formatPrice, discountPercent } from '@/lib/utils';
import { GiftSetBuy } from '@/components/product/gift-set-buy';

export const revalidate = 120;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const g = await getGiftSetBySlug(params.slug);
  if (!g) return { title: 'Not found' };
  return {
    title: g.name,
    description: g.description ?? `${g.name} — a curated RR BROTHERS gift set.`,
    alternates: { canonical: `/gifting/${g.slug}` },
    openGraph: { title: g.name, images: g.cover_image_url ? [g.cover_image_url] : undefined },
  };
}

export default async function GiftSetPage({ params }: { params: { slug: string } }) {
  const g = await getGiftSetBySlug(params.slug);
  if (!g || !g.is_published) notFound();
  const off = discountPercent(g.original_price, g.bundle_price);

  return (
    <div className="container-x py-10 md:py-16">
      <nav aria-label="Breadcrumb" className="mb-6 font-mono text-[10px] uppercase tracking-wideish text-smoke">
        <Link href="/" className="hover:text-brass">Home</Link><span className="mx-2">/</span>
        <Link href="/gifting" className="hover:text-brass">Gifting</Link><span className="mx-2">/</span>
        <span className="text-bone">{g.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-square border border-bone/10 bg-ink-800">
          {g.cover_image_url ? (
            <Image src={g.cover_image_url} alt={g.name} fill priority sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center bg-halftone bg-halftone">
              <Gift size={64} className="text-brass/40" />
            </div>
          )}
          {off > 0 && <span className="badge-sale absolute left-4 top-4">Save {off}%</span>}
        </div>

        <div>
          <span className="kicker">The Gift Edit</span>
          <h1 className="mt-3 text-3xl leading-[0.95] tracking-tight md:text-5xl">{g.name}</h1>
          {g.description && <p className="mt-4 text-base leading-relaxed text-smoke">{g.description}</p>}

          <div className="mt-6 flex items-baseline gap-3">
            <span className="font-display text-3xl text-brass">{formatPrice(g.bundle_price)}</span>
            <span className="font-mono text-sm text-smoke line-through">{formatPrice(g.original_price)}</span>
            {off > 0 && <span className="font-mono text-[10px] uppercase tracking-wideish text-brass">{off}% off</span>}
          </div>

          {!!g.items?.length && (
            <section className="mt-8 border border-bone/15 bg-ink-800 p-5">
              <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">What's inside</h2>
              <ul className="space-y-3">
                {g.items.map((it) => (
                  <li key={it.product_id} className="flex items-center gap-3 border-b border-bone/10 pb-3 last:border-0 last:pb-0">
                    <span className="font-mono text-[10px] text-brass">×{it.quantity}</span>
                    {it.product ? (
                      <Link href={`/product/${it.product.slug}`} className="font-display text-sm uppercase tracking-tight hover:text-brass">
                        {it.product.name}
                      </Link>
                    ) : <span className="text-sm text-smoke">Item</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-8"><GiftSetBuy giftSet={g} /></div>
        </div>
      </div>
    </div>
  );
}
