import type { Product } from '@/lib/types';
import { ProductCard } from '@/components/product/product-card';
import { SectionHead } from '@/components/ui/section-head';

export function ProductRail({ kicker, title, subtitle, ctaLabel, ctaUrl, products, priority }: {
  kicker?: string | null; title?: string | null; subtitle?: string | null;
  ctaLabel?: string | null; ctaUrl?: string | null; products: Product[]; priority?: boolean;
}) {
  if (!products.length) return null;
  return (
    <section className="container-x py-16 md:py-24">
      <SectionHead kicker={kicker} title={title} subtitle={subtitle} ctaLabel={ctaLabel} ctaUrl={ctaUrl} />
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
        {products.map((p, i) => <ProductCard key={p.id} product={p} priority={priority && i < 4} />)}
      </div>
    </section>
  );
}
