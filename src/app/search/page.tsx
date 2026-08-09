import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getProducts, getNavCategories } from '@/lib/queries';
import { parseShopParams, PAGE_SIZE } from '@/lib/shop-params';
import { ProductGrid } from '@/components/shop/product-grid';
import { Pagination } from '@/components/shop/pagination';
import { SearchBox } from '@/components/shop/search-box';

export const metadata: Metadata = { title: 'Search', robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const q = typeof searchParams.q === 'string' ? searchParams.q.trim() : '';
  const { query, page } = parseShopParams(searchParams, { search: q || undefined });
  const [{ products, count }, categories] = await Promise.all([
    q ? getProducts(query) : Promise.resolve({ products: [], count: 0 }),
    getNavCategories(),
  ]);

  return (
    <div className="container-x py-10 md:py-16">
      <h1 className="text-3xl tracking-tight md:text-5xl">Search the archive</h1>
      <div className="mt-6 max-w-2xl">
        <Suspense fallback={<div className="skeleton h-12 w-full" />}>
          <SearchBox categories={categories} />
        </Suspense>
      </div>

      {q ? (
        <div className="mt-12">
          <p className="mb-6 font-mono text-[10px] uppercase tracking-wideish text-smoke">
            {count} result{count === 1 ? '' : 's'} for “{q}”
          </p>
          <ProductGrid products={products} emptyTitle="Nothing matched your style."
            emptyCopy={`We couldn't find anything for “${q}”. Try a category, a note, or a movement.`} />
          <Suspense fallback={null}><Pagination page={page} pageCount={Math.ceil(count / PAGE_SIZE)} /></Suspense>
        </div>
      ) : null}
    </div>
  );
}
