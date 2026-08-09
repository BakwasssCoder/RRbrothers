import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  getProductBySlug, getCategoryAttributes, getRelatedProducts, getProductReviews,
  sortedImages, getSettings,
} from '@/lib/queries';
import { createStaticClient } from '@/lib/supabase/static';
import { Gallery } from '@/components/product/gallery';
import { BuyBox } from '@/components/product/buy-box';
import { SpecPanel, FragrancePyramid } from '@/components/product/spec-panel';
import { ReviewForm } from '@/components/product/review-form';
import { ProductCard } from '@/components/product/product-card';
import { Stars } from '@/components/ui/stars';
import { effectivePrice, formatDate } from '@/lib/utils';
import { Truck, RotateCcw, ShieldCheck } from 'lucide-react';


export async function generateStaticParams() {
  try {
    const sb = createStaticClient();
    if (!sb) return [];
    const { data } = await sb.from('products').select('slug').eq('status', 'published').limit(200);
    return (data ?? []).map((p) => ({ slug: p.slug }));
  } catch (e) {
    console.warn('[generateStaticParams] products:', (e as Error).message);
    return [];
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProductBySlug(params.slug);
  if (!p) return { title: 'Not found' };
  const img = p.og_image_url ?? sortedImages(p)[0]?.url;
  return {
    title: p.seo_title ?? p.name,
    description: p.seo_description ?? p.short_description ?? p.description?.slice(0, 155) ?? undefined,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: {
      type: 'website', title: p.name,
      description: p.short_description ?? undefined,
      images: img ? [{ url: img, width: 1200, height: 1200, alt: p.name }] : undefined,
    },
    twitter: { card: 'summary_large_image', images: img ? [img] : undefined },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProductBySlug(params.slug);
  if (!product || product.status !== 'published') notFound();

  const [attributes, related, reviews, settings] = await Promise.all([
    product.category_id ? getCategoryAttributes(product.category_id) : Promise.resolve([]),
    getRelatedProducts(product, 4),
    getProductReviews(product.id),
    getSettings(),
  ]);

  const images = sortedImages(product);
  const price = effectivePrice(product);
  const inStock = !product.track_inventory ||
    (product.inventory ?? []).some((r) => r.stock - r.reserved > 0);
  const kind = product.category?.kind;

  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product',
    name: product.name, sku: product.sku ?? undefined,
    description: product.short_description ?? product.description ?? undefined,
    image: images.map((i) => i.url),
    brand: { '@type': 'Brand', name: settings.brand_name },
    ...(product.rating_count > 0 && {
      aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating_avg, reviewCount: product.rating_count },
    }),
    offers: {
      '@type': 'Offer', price, priceCurrency: 'INR',
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/product/${product.slug}`,
    },
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: '/shop' },
      ...(product.category ? [{ '@type': 'ListItem', position: 3, name: product.category.name, item: `/c/${product.category.slug}` }] : []),
      { '@type': 'ListItem', position: 4, name: product.name, item: `/product/${product.slug}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <div className="container-x py-8 md:py-12">
        <nav aria-label="Breadcrumb" className="mb-6 font-mono text-[10px] uppercase tracking-wideish text-smoke">
          <Link href="/" className="hover:text-brass">Home</Link><span className="mx-2">/</span>
          <Link href="/shop" className="hover:text-brass">Shop</Link>
          {product.category && (
            <>
              <span className="mx-2">/</span>
              <Link href={`/c/${product.category.slug}`} className="hover:text-brass">{product.category.name}</Link>
            </>
          )}
          <span className="mx-2">/</span><span className="text-bone">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <Gallery images={images} name={product.name} />

          <div>
            <div className="flex items-center gap-3">
              <span className="kicker">{product.category?.name}</span>
              {product.is_limited && <span className="badge border-brass bg-brass text-ink">Limited Run</span>}
              {product.is_new_arrival && <span className="badge-new">Just Dropped</span>}
            </div>
            <h1 className="mt-3 text-3xl leading-[0.95] tracking-tight md:text-5xl">{product.name}</h1>
            {product.short_description && (
              <p className="mt-3 font-mono text-[11px] uppercase tracking-wideish text-smoke">{product.short_description}</p>
            )}
            {product.rating_count > 0 && (
              <a href="#reviews" className="mt-3 inline-block">
                <Stars value={product.rating_avg} count={product.rating_count} size={14} />
              </a>
            )}
            {product.sku && (
              <p className="mt-2 font-mono text-[10px] uppercase tracking-wideish text-smoke/60">SKU · {product.sku}</p>
            )}

            <div className="mt-6"><BuyBox product={product} /></div>

            <ul className="mt-8 grid grid-cols-3 gap-px border border-bone/10 bg-bone/10">
              {[
                { Icon: Truck, label: settings.free_shipping_threshold ? `Free above ₹${settings.free_shipping_threshold}` : 'Fast shipping' },
                { Icon: RotateCcw, label: `${settings.return_window_days}-day returns` },
                { Icon: ShieldCheck, label: product.warranty ?? 'Quality checked' },
              ].map(({ Icon, label }) => (
                <li key={label} className="flex flex-col items-center gap-1.5 bg-ink px-2 py-4 text-center">
                  <Icon size={16} className="text-brass" aria-hidden />
                  <span className="font-mono text-[9px] uppercase tracking-wideish text-smoke">{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {product.story && (
          <section className="mt-16 border-y border-bone/15 py-12 text-center">
            <span className="kicker mb-4">The Story</span>
            <p className="mx-auto max-w-2xl font-serif text-xl italic leading-relaxed text-bone/85 md:text-3xl">
              “{product.story}”
            </p>
          </section>
        )}

        {product.description && (
          <section className="mt-12 grid gap-8 md:grid-cols-12">
            <h2 className="font-mono text-[10px] uppercase tracking-ultra text-brass md:col-span-3">Description</h2>
            <div className="md:col-span-9">
              <p className="whitespace-pre-line text-base leading-relaxed text-bone/80">{product.description}</p>
            </div>
          </section>
        )}

        {(kind === 'perfume' || kind === 'attar') && <FragrancePyramid product={product} />}
        <SpecPanel product={product} attributes={attributes} />

        <section id="reviews" className="mt-16 scroll-mt-24">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-bone/15 pb-4">
            <div>
              <span className="kicker mb-2">Word of mouth</span>
              <h2 className="text-2xl tracking-tight md:text-4xl">Reviews</h2>
            </div>
            {product.rating_count > 0 && (
              <div className="text-right">
                <p className="font-display text-3xl text-brass">{product.rating_avg.toFixed(1)}</p>
                <Stars value={product.rating_avg} count={product.rating_count} />
              </div>
            )}
          </div>

          {reviews.length === 0 ? (
            <p className="py-8 text-sm text-smoke">No reviews yet. Be the first to say something.</p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {reviews.map((r) => (
                <article key={r.id} className="panel p-5">
                  <div className="flex items-center justify-between">
                    <Stars value={r.rating} />
                    <span className="font-mono text-[9px] uppercase tracking-wideish text-smoke">{formatDate(r.created_at)}</span>
                  </div>
                  {r.title && <h3 className="mt-3 font-display text-base uppercase tracking-tight">{r.title}</h3>}
                  {r.body && <p className="mt-2 text-sm leading-relaxed text-smoke">{r.body}</p>}
                  <p className="mt-3 font-mono text-[10px] uppercase tracking-wideish text-bone/70">
                    {r.author_name}{r.is_verified_purchase && <span className="ml-2 text-brass">✓ Verified purchase</span>}
                  </p>
                </article>
              ))}
            </div>
          )}
          <div className="mt-6"><ReviewForm productId={product.id} /></div>
        </section>

        {related.length > 0 && (
          <section className="mt-20">
            <div className="mb-8">
              <span className="kicker mb-2">More from the house</span>
              <h2 className="text-2xl tracking-tight md:text-4xl">You may also like</h2>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
              {related.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
