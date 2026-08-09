import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getProducts, getNavCategories, getCategoryAttributes } from '@/lib/queries';
import { parseShopParams, PAGE_SIZE } from '@/lib/shop-params';
import { FilterSidebar } from '@/components/shop/filter-sidebar';
import { SortSelect } from '@/components/shop/sort-select';
import { ProductGrid } from '@/components/shop/product-grid';
import { Pagination } from '@/components/shop/pagination';

export const metadata: Metadata = {
  title: 'Shop All',
  description: 'Every piece in the RR BROTHERS archive — watches, fragrance, attar, eyewear and accessories.',
};
export const revalidate = 60;

export default async function ShopPage({ searchParams }:
  { searchParams: Record<string, string | string[] | undefined> }) {
  const { query, page } = parseShopParams(searchParams);
  const [{ products, count }, categories] = await Promise.all([getProducts(query), getNavCategories()]);

  // If a single category is selected, surface its attribute filters.
  const active = categories.find((c) => c.slug === query.categorySlug);
  const attributes = active ? await getCategoryAttributes(active.id) : [];

  return (
    <div className="container-x py-10 md:py-14">
      <header className="mb-8">
        <span className="kicker mb-3"><span className="h-px w-8 bg-brass" aria-hidden />THE ARCHIVE</span>
        <h1 className="text-4xl tracking-tight md:text-6xl">Shop Everything</h1>
        <p className="mt-3 text-sm text-smoke">{count} piece{count === 1 ? '' : 's'} in the current issue.</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr] lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:h-fit">
          <Suspense fallback={<div className="skeleton h-96 w-full" />}>
            <FilterSidebar config={{ categories, attributes, priceMax: 20000 }} />
          </Suspense>
        </div>

        <div>
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-bone/10 pb-4">
            <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">
              Showing {products.length} of {count}
            </p>
            <Suspense fallback={null}><SortSelect /></Suspense>
          </div>
          <ProductGrid products={products} />
          <Suspense fallback={null}>
            <Pagination page={page} pageCount={Math.ceil(count / PAGE_SIZE)} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
