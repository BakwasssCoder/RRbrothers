import Link from 'next/link';
import type { HomepageSection, Review } from '@/lib/types';
import { Stars } from '@/components/ui/stars';
import { SectionHead } from '@/components/ui/section-head';

export function ReviewsBand({ section, reviews }: { section: HomepageSection; reviews: Review[] }) {
  if (!reviews.length) return null;
  return (
    <section className="container-x py-16 md:py-24">
      <SectionHead kicker={section.kicker} title={section.title} />
      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-3 md:px-0">
        {reviews.map((r) => (
          <figure key={r.id} className="panel w-[80vw] shrink-0 snap-start p-6 md:w-auto">
            <Stars value={r.rating} />
            {r.title && <figcaption className="mt-3 font-display text-base uppercase tracking-tight">{r.title}</figcaption>}
            {r.body && <blockquote className="mt-2 line-clamp-4 text-sm leading-relaxed text-smoke">“{r.body}”</blockquote>}
            <div className="mt-4 flex items-center justify-between border-t border-bone/10 pt-3">
              <span className="font-mono text-[10px] uppercase tracking-wideish text-bone/70">
                {r.author_name}{r.is_verified_purchase && <span className="ml-2 text-brass">✓ Verified</span>}
              </span>
              {r.product && (
                <Link href={`/product/${r.product.slug}`} className="font-mono text-[9px] uppercase tracking-wideish text-brass">
                  {r.product.name}
                </Link>
              )}
            </div>
          </figure>
        ))}
      </div>
    </section>
  );
}
