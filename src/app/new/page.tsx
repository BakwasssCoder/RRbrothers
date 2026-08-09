import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getProducts, getNavCategories } from '@/lib/queries';
import { parseShopParams, PAGE_SIZE } from '@/lib/shop-params';
import { ProductGrid } from '@/components/shop/product-grid';
import { SortSelect } from '@/components/shop/sort-select';
import { Pagination } from '@/components/shop/pagination';
import { FilterSidebar } from '@/components/shop/filter-sidebar';

export const metadata: Metadata = {
  title: 'New Arrivals',
  description: 'Just dropped at RR BROTHERS — the newest watches, fragrances, attars and accessories.',
  alternates: { canonical: '/new' },
};
export const revalidate = 60;

export default async function NewPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const { query, page } = parseShopParams(searchParams, { newArrival: true, sort: 'newest' });
  const [{ products, count }, categories] = await Promise.all([getProducts(query), getNavCategories()]);

  return (
    <div className="container-x py-10 md:py-14">
      <header className="mb-10">
        <span className="kicker mb-3"><span className="h-px w-8 bg-brass" aria-hidden />JUST DROPPED</span>
        <h1 className="text-4xl tracking-tight md:text-7xl">New Arrivals</h1>
        <p className="mt-3 max-w-lg font-serif text-lg italic text-bone/70">Fresh into the vault. Usually not for long.</p>
      </header>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr] lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:h-fit">
          <Suspense fallback={null}><FilterSidebar config={{ categories, attributes: [], priceMax: 20000 }} /></Suspense>
        </div>
        <div>
          <div className="mb-6 flex items-center justify-between border-b border-bone/10 pb-4">
            <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{count} new pieces</p>
            <Suspense fallback={null}><SortSelect /></Suspense>
          </div>
          <ProductGrid products={products} emptyTitle="Nothing new — yet."
            emptyCopy="The next drop is being prepared. Join the newsletter to hear it first." />
          <Suspense fallback={null}><Pagination page={page} pageCount={Math.ceil(count / PAGE_SIZE)} /></Suspense>
        </div>
      </div>
    </div>
  );
}
