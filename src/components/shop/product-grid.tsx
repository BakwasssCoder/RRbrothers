import type { Product } from '@/lib/types';
import { ProductCard } from '@/components/product/product-card';
import { EmptyState } from '@/components/ui/empty-state';

export function ProductGrid({ products, emptyTitle = 'Nothing matched your style.', emptyCopy }:
  { products: Product[]; emptyTitle?: string; emptyCopy?: string }) {
  if (!products.length) {
    return <EmptyState title={emptyTitle}
      copy={emptyCopy ?? 'Try loosening a filter or two — the archive is bigger than it looks.'}
      ctaLabel="Browse Everything" ctaUrl="/shop" />;
  }
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6">
      {products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
    </div>
  );
}
