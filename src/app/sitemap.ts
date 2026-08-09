import type { MetadataRoute } from 'next';
import { createStaticClient } from '@/lib/supabase/static';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sb = createStaticClient();
  const [{ data: products }, { data: categories }, { data: collections }, { data: giftSets }] = await Promise.all([
    sb.from('products').select('slug,updated_at').eq('status', 'published'),
    sb.from('categories').select('slug').eq('is_active', true),
    sb.from('collections').select('slug').eq('is_published', true),
    sb.from('gift_sets').select('slug').eq('is_published', true),
  ]);

  const staticRoutes = ['', '/shop', '/new', '/sale', '/gifting', '/about', '/contact', '/track',
    '/policies/shipping', '/policies/returns', '/policies/warranty', '/policies/privacy', '/policies/terms'];

  return [
    ...staticRoutes.map((r) => ({
      url: `${SITE}${r}`, lastModified: new Date(),
      changeFrequency: (r === '' ? 'daily' : 'weekly') as 'daily' | 'weekly',
      priority: r === '' ? 1 : 0.7,
    })),
    ...(categories ?? []).map((c) => ({ url: `${SITE}/c/${c.slug}`, changeFrequency: 'daily' as const, priority: 0.9 })),
    ...(products ?? []).map((p) => ({
      url: `${SITE}/product/${p.slug}`, lastModified: new Date(p.updated_at),
      changeFrequency: 'weekly' as const, priority: 0.8,
    })),
    ...(collections ?? []).map((c) => ({ url: `${SITE}/collections/${c.slug}`, priority: 0.6 })),
    ...(giftSets ?? []).map((g) => ({ url: `${SITE}/gifting/${g.slug}`, priority: 0.6 })),
  ];
}
