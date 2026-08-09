import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { getProducts } from '@/lib/queries';
import { createClient } from '@/lib/supabase/server';
import { ProductGrid } from '@/components/shop/product-grid';

export const revalidate = 120;

async function getCollection(slug: string) {
  const sb = createClient();
  const { data } = await sb.from('collections').select('*').eq('slug', slug).eq('is_published', true).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = await getCollection(params.slug);
  if (!c) return { title: 'Not found' };
  return {
    title: c.seo_title ?? c.name,
    description: c.seo_description ?? c.description ?? undefined,
    alternates: { canonical: `/collections/${c.slug}` },
    openGraph: { title: c.name, images: c.banner_url ? [c.banner_url] : undefined },
  };
}

export default async function CollectionPage({ params }: { params: { slug: string } }) {
  const collection = await getCollection(params.slug);
  if (!collection) notFound();
  const { products } = await getProducts({ collectionSlug: params.slug, limit: 48 });

  return (
    <div>
      <section className="relative border-b border-bone/10">
        {collection.banner_url && (
          <>
            <Image src={collection.banner_url} alt="" fill sizes="100vw" priority className="object-cover opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
          </>
        )}
        <div className="container-x relative py-16 md:py-24">
          <span className="kicker mb-4"><span className="h-px w-8 bg-brass" aria-hidden />Collection</span>
          <h1 className="text-5xl leading-[0.9] tracking-tight md:text-8xl">{collection.name}</h1>
          {collection.description && (
            <p className="mt-5 max-w-lg font-serif text-lg italic text-bone/75">{collection.description}</p>
          )}
        </div>
      </section>
      <div className="container-x py-12">
        <ProductGrid products={products} emptyTitle="This collection is still being curated." />
      </div>
    </div>
  );
}
