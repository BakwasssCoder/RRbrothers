import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getProducts, getNavCategories } from '@/lib/queries';
import { parseShopParams, PAGE_SIZE } from '@/lib/shop-params';
import { ProductGrid } from '@/components/shop/product-grid';
import { SortSelect } from '@/components/shop/sort-select';
import { Pagination } from '@/components/shop/pagination';
import { FilterSidebar } from '@/components/shop/filter-sidebar';
import { formatPrice, effectivePrice } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Sale',
  description: 'Reduced pieces from the RR BROTHERS archive. Real prices, real savings.',
  alternates: { canonical: '/sale' },
};
export const revalidate = 60;

export default async function SalePage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const { query, page } = parseShopParams(searchParams, { onSale: true, sort: 'discount' });
  const [{ products, count }, categories] = await Promise.all([getProducts(query), getNavCategories()]);

  // Savings are computed from actual MRP vs sale price — never invented.
  const totalSaving = products.reduce((s, p) => s + Math.max(p.mrp - effectivePrice(p), 0), 0);

  return (
    <div>
      <section className="border-b border-bone/10 bg-oxblood/10">
        <div className="container-x py-14 md:py-20">
          <span className="kicker mb-3"><span className="h-px w-8 bg-brass" aria-hidden />MARKED DOWN</span>
          <h1 className="text-5xl leading-[0.9] tracking-tight md:text-8xl">Sale</h1>
          <p className="mt-4 max-w-lg font-serif text-lg italic text-bone/70">
            {count} piece{count === 1 ? '' : 's'} reduced.
            {totalSaving > 0 && <> Up to {formatPrice(Math.max(...products.map((p) => p.mrp - effectivePrice(p)), 0))} off a single piece.</>}
          </p>
        </div>
      </section>

      <div className="container-x py-10 md:py-14">
        <div className="grid gap-8 lg:grid-cols-[240px_1fr] lg:gap-12">
          <div className="lg:sticky lg:top-24 lg:h-fit">
            <Suspense fallback={null}><FilterSidebar config={{ categories, attributes: [], priceMax: 20000 }} /></Suspense>
          </div>
          <div>
            <div className="mb-6 flex items-center justify-between border-b border-bone/10 pb-4">
              <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{count} results</p>
              <Suspense fallback={null}><SortSelect /></Suspense>
            </div>
            <ProductGrid products={products} emptyTitle="No sale running right now."
              emptyCopy="Everything is at full price today. Check back — or browse the archive." />
            <Suspense fallback={null}><Pagination page={page} pageCount={Math.ceil(count / PAGE_SIZE)} /></Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
