import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Suspense } from 'react';
import { getCategoryBySlug, getCategoryAttributes, getProducts, getNavCategories } from '@/lib/queries';
import { parseShopParams, PAGE_SIZE } from '@/lib/shop-params';
import { FilterSidebar } from '@/components/shop/filter-sidebar';
import { SortSelect } from '@/components/shop/sort-select';
import { ProductGrid } from '@/components/shop/product-grid';
import { Pagination } from '@/components/shop/pagination';
import { createStaticClient } from '@/lib/supabase/static';


export async function generateStaticParams() {
  try {
    const sb = createStaticClient();
    if (!sb) return [];
    const { data } = await sb.from('categories').select('slug').eq('is_active', true);
    return (data ?? []).map((c) => ({ slug: c.slug }));
  } catch (e) {
    // Never fail the build over prerendering — these routes render on demand.
    console.warn('[generateStaticParams] categories:', (e as Error).message);
    return [];
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const cat = await getCategoryBySlug(params.slug);
  if (!cat) return { title: 'Not found' };
  return {
    title: cat.seo_title ?? cat.name,
    description: cat.seo_description ?? cat.description ?? `Shop ${cat.name} at RR BROTHERS. ${cat.tagline ?? ''}`,
    alternates: { canonical: `/c/${cat.slug}` },
    openGraph: { title: cat.name, images: cat.banner_url ? [cat.banner_url] : undefined },
  };
}

const KIND_COPY: Record<string, { kicker: string; blurb: string }> = {
  watch: { kicker: 'CASE FILE · TIME', blurb: 'Movements, cases and straps — chosen for the wrist, not the shelf.' },
  perfume: { kicker: 'CASE FILE · SCENT', blurb: 'Built in three acts: top, heart, base.' },
  attar: { kicker: 'CASE FILE · HERITAGE', blurb: 'Alcohol-free oils, pressed the old way.' },
  eyewear: { kicker: 'CASE FILE · STYLE', blurb: 'Frames that finish the sentence.' },
  accessory: { kicker: 'CASE FILE · DETAILS', blurb: 'The small things people notice.' },
  generic: { kicker: 'THE ARCHIVE', blurb: '' },
};

export default async function CategoryPage({ params, searchParams }:
  { params: { slug: string }; searchParams: Record<string, string | string[] | undefined> }) {
  const cat = await getCategoryBySlug(params.slug);
  if (!cat || !cat.is_active) notFound();

  const { query, page } = parseShopParams(searchParams, { categorySlug: cat.slug });
  const [{ products, count }, attributes, allCats] = await Promise.all([
    getProducts(query), getCategoryAttributes(cat.id), getNavCategories(),
  ]);
  const children = allCats.find((c) => c.id === cat.id)?.children
    ?? allCats.flatMap((c) => c.children ?? []).filter((c) => c.parent_id === cat.id);
  const copy = KIND_COPY[cat.kind] ?? KIND_COPY.generic;

  return (
    <div>
      <section className="relative overflow-hidden border-b border-bone/10">
        {cat.banner_url && (
          <>
            <Image src={cat.banner_url} alt="" fill sizes="100vw" priority className="object-cover opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
          </>
        )}
        <div className="container-x relative py-16 md:py-24">
          <nav aria-label="Breadcrumb" className="mb-5 font-mono text-[10px] uppercase tracking-wideish text-smoke">
            <Link href="/" className="hover:text-brass">Home</Link>
            <span className="mx-2">/</span>
            <Link href="/shop" className="hover:text-brass">Shop</Link>
            <span className="mx-2">/</span>
            <span className="text-bone">{cat.name}</span>
          </nav>
          <span className="kicker mb-4"><span className="h-px w-8 bg-brass" aria-hidden />{copy.kicker}</span>
          <h1 className="text-5xl leading-[0.9] tracking-tight md:text-8xl">{cat.name}</h1>
          <p className="mt-5 max-w-lg font-serif text-lg italic text-bone/75">
            {cat.tagline ?? cat.description ?? copy.blurb}
          </p>

          {children.length > 0 && (
            <div className="no-scrollbar mt-8 flex gap-2 overflow-x-auto">
              {children.map((s) => (
                <Link key={s.id} href={`/c/${s.slug}`}
                  className="shrink-0 border border-bone/25 px-4 py-2 font-mono text-[10px] uppercase tracking-wideish hover:border-brass hover:text-brass">
                  {s.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="container-x py-10 md:py-14">
        <div className="grid gap-8 lg:grid-cols-[240px_1fr] lg:gap-12">
          <div className="lg:sticky lg:top-24 lg:h-fit">
            <Suspense fallback={<div className="skeleton h-96 w-full" />}>
              <FilterSidebar config={{ categories: children, attributes, priceMax: 20000 }} />
            </Suspense>
          </div>
          <div>
            <div className="mb-6 flex items-center justify-between gap-4 border-b border-bone/10 pb-4">
              <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{count} results</p>
              <Suspense fallback={null}><SortSelect /></Suspense>
            </div>
            <ProductGrid products={products} />
            <Suspense fallback={null}>
              <Pagination page={page} pageCount={Math.ceil(count / PAGE_SIZE)} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
