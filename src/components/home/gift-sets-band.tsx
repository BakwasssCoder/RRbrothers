import Link from 'next/link';
import Image from 'next/image';
import { Gift } from 'lucide-react';
import type { GiftSet, HomepageSection } from '@/lib/types';
import { SectionHead } from '@/components/ui/section-head';
import { formatPrice, discountPercent } from '@/lib/utils';

export function GiftSetsBand({ section, sets }: { section: HomepageSection; sets: GiftSet[] }) {
  if (!sets.length) return null;
  return (
    <section className="container-x py-16 md:py-24">
      <SectionHead kicker={section.kicker} title={section.title} subtitle={section.subtitle}
        ctaLabel={section.cta_label} ctaUrl={section.cta_url} />
      <div className="grid gap-5 md:grid-cols-3">
        {sets.slice(0, 3).map((g) => {
          const off = discountPercent(g.original_price, g.bundle_price);
          return (
            <Link key={g.id} href={`/gifting/${g.slug}`} className="group panel-hard relative overflow-hidden bg-ink-800">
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
              </div>
              <div className="p-5">
                <span className="kicker">Gift Set</span>
                <h3 className="mt-2 text-xl tracking-tight group-hover:text-brass">{g.name}</h3>
                {g.description && <p className="mt-2 line-clamp-2 text-sm text-smoke">{g.description}</p>}
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-display text-xl text-brass">{formatPrice(g.bundle_price)}</span>
                  <span className="font-mono text-xs text-smoke line-through">{formatPrice(g.original_price)}</span>
                </div>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wideish text-smoke">
                  {g.items?.length ?? 0} pieces · {g.stock > 0 ? `${g.stock} sets left` : 'Sold out'}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
