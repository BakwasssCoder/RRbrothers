import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { rethrowIfNextBailout } from '@/lib/next-bailout';
import type {
  Banner, Category, CategoryAttribute, Collection, GiftSet,
  HomepageSection, Product, Review, SiteSettings,
} from '@/lib/types';

const PRODUCT_SELECT = `
  *,
  category:categories(id,name,slug,kind),
  images:product_images(id,url,alt,sort_order,is_primary),
  variants:product_variants(id,name,option_type,option_value,sku,price,mrp,sale_price,image_url,sort_order,is_active),
  inventory(id,product_id,variant_id,stock,reserved,sold)
`;

/** Used when the database is unreachable so the shell still renders. */
const DEFAULT_SETTINGS = {
  brand_name: 'RR BROTHERS', tagline: 'TIME. SCENT. STYLE.',
  currency: 'INR', accent_color: '#C9A227',
  announcement_enabled: true, announcement_text: 'FREE SHIPPING ABOVE ₹999',
  shipping_fee: 79, free_shipping_threshold: 999, express_shipping_fee: 149,
  cod_enabled: true, cod_fee: 49, cod_max_order_value: 5000, return_window_days: 7,
} as SiteSettings;


type SB = ReturnType<typeof createClient>;

/**
 * Runs a query with the request-scoped client, returning `fallback` if the
 * database is unreachable or unconfigured. Next's dynamic-rendering bailout is
 * always re-thrown — swallowing it would silently break rendering.
 */
async function safe<T>(fallback: T, fn: (sb: SB) => Promise<T>): Promise<T> {
  let sb: SB;
  try {
    sb = createClient();
  } catch (e) {
    rethrowIfNextBailout(e);
    console.warn('[supabase]', (e as Error).message);
    return fallback;
  }
  try {
    return await fn(sb);
  } catch (e) {
    rethrowIfNextBailout(e);
    console.warn('[supabase query]', (e as Error).message);
    return fallback;
  }
}

/** True when the storefront has no usable database connection. */
export async function isConfigured(): Promise<boolean> {
  return safe(false, async (sb) => {
    const { error } = await sb.from('site_settings').select('id').limit(1);
    return !error;
  });
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const sb = createClient();
    const { data } = await sb.from('site_settings').select('*').eq('id', true).single();
    return (data ?? DEFAULT_SETTINGS) as SiteSettings;
  } catch (e) {
    rethrowIfNextBailout(e);
    console.warn('[getSettings]', (e as Error).message);
    return DEFAULT_SETTINGS;
  }
});

export const getNavCategories = cache(async (): Promise<Category[]> => {
  try {
    const sb = createClient();
    const { data } = await sb.from('categories').select('*')
      .eq('is_active', true).order('sort_order');
    const all = (data ?? []) as Category[];
    const roots = all.filter((c) => !c.parent_id);
    return roots.map((r) => ({ ...r, children: all.filter((c) => c.parent_id === r.id) }));
  } catch (e) {
    rethrowIfNextBailout(e);
    console.warn('[getNavCategories]', (e as Error).message);
    return [];
  }
});

export const getCategoryBySlug = cache(async (slug: string) =>
  safe<Category | null>(null, async (sb) => {
    const { data } = await sb.from('categories').select('*').eq('slug', slug).maybeSingle();
    return (data as Category) ?? null;
  }));

export const getCategoryAttributes = cache(async (categoryId: string): Promise<CategoryAttribute[]> =>
  safe<CategoryAttribute[]>([], async (sb) => {
    // attributes may be defined on the parent category — walk up one level
    const { data: cat } = await sb.from('categories').select('id,parent_id').eq('id', categoryId).maybeSingle();
    const ids = [categoryId, cat?.parent_id].filter(Boolean) as string[];
    const { data } = await sb.from('category_attributes').select('*')
      .in('category_id', ids).order('sort_order');
    return (data ?? []) as CategoryAttribute[];
  }));

export const getHomepageSections = cache(async (): Promise<HomepageSection[]> => {
  try {
    const sb = createClient();
    const { data } = await sb.from('homepage_sections').select('*')
      .eq('is_enabled', true).order('sort_order');
    return (data ?? []) as HomepageSection[];
  } catch (e) {
    rethrowIfNextBailout(e);
    console.warn('[getHomepageSections]', (e as Error).message);
    return [];
  }
});

export const getActiveHeroBanner = cache(async (): Promise<Banner | null> =>
  safe<Banner | null>(null, async (sb) => {
    const now = new Date().toISOString();
    const { data } = await sb.from('banners').select('*')
      .eq('position', 'hero').eq('is_active', true)
      .or(`starts_at.is.null,starts_at.lte.${now}`)
      .order('priority', { ascending: false }).limit(5);
    const list = (data ?? []) as Banner[];
    return list.find((b) => !b.ends_at || new Date(b.ends_at) > new Date()) ?? null;
  }));

export interface ProductQuery {
  categorySlug?: string;
  categoryIds?: string[];
  collectionSlug?: string;
  featured?: boolean;
  newArrival?: boolean;
  onSale?: boolean;
  search?: string;
  tags?: string[];
  minPrice?: number;
  maxPrice?: number;
  attrs?: Record<string, string[]>;
  sort?: 'featured' | 'newest' | 'popular' | 'price_asc' | 'price_desc' | 'discount';
  limit?: number;
  offset?: number;
}

export async function getProducts(q: ProductQuery = {}): Promise<{ products: Product[]; count: number }> {
  let sb: ReturnType<typeof createClient>;
  try { sb = createClient(); } catch (e) {
    rethrowIfNextBailout(e);
    console.warn('[getProducts]', (e as Error).message);
    return { products: [], count: 0 };
  }
  let categoryIds = q.categoryIds;

  if (q.categorySlug) {
    const { data: cats } = await sb.from('categories').select('id,parent_id,slug');
    const all = cats ?? [];
    const root = all.find((c) => c.slug === q.categorySlug);
    if (root) categoryIds = [root.id, ...all.filter((c) => c.parent_id === root.id).map((c) => c.id)];
    else categoryIds = ['00000000-0000-0000-0000-000000000000'];
  }

  if (q.collectionSlug) {
    const { data: col } = await sb.from('collections').select('id').eq('slug', q.collectionSlug).maybeSingle();
    if (col) {
      const { data: cp } = await sb.from('collection_products').select('product_id').eq('collection_id', col.id);
      const ids = (cp ?? []).map((r) => r.product_id);
      if (!ids.length) return { products: [], count: 0 };
      let b = sb.from('products').select(PRODUCT_SELECT, { count: 'exact' })
        .eq('status', 'published').in('id', ids);
      const { data, count } = await b.range(q.offset ?? 0, (q.offset ?? 0) + (q.limit ?? 24) - 1);
      return { products: (data ?? []) as Product[], count: count ?? 0 };
    }
    return { products: [], count: 0 };
  }

  let b = sb.from('products').select(PRODUCT_SELECT, { count: 'exact' }).eq('status', 'published');

  if (categoryIds?.length) b = b.in('category_id', categoryIds);
  if (q.featured) b = b.eq('is_featured', true);
  if (q.newArrival) b = b.eq('is_new_arrival', true);
  if (q.onSale) b = b.not('sale_price', 'is', null);
  if (q.tags?.length) b = b.overlaps('tags', q.tags);
  if (q.minPrice != null) b = b.gte('price', q.minPrice);
  if (q.maxPrice != null) b = b.lte('price', q.maxPrice);
  if (q.search) b = b.or(`name.ilike.%${q.search}%,sku.ilike.%${q.search}%,short_description.ilike.%${q.search}%`);

  // JSONB attribute filters: value may be a scalar or contained in an array
  if (q.attrs) {
    for (const [key, values] of Object.entries(q.attrs)) {
      if (!values?.length) continue;
      const ors = values.flatMap((v) => [
        `attributes->>${key}.eq.${v}`,
        `attributes.cs.${JSON.stringify({ [key]: [v] })}`,
      ]);
      b = b.or(ors.join(','));
    }
  }

  switch (q.sort) {
    case 'newest': b = b.order('published_at', { ascending: false, nullsFirst: false }); break;
    case 'popular': b = b.order('units_sold', { ascending: false }).order('rating_avg', { ascending: false }); break;
    case 'price_asc': b = b.order('price', { ascending: true }); break;
    case 'price_desc': b = b.order('price', { ascending: false }); break;
    case 'discount': b = b.order('mrp', { ascending: false }); break;
    default:
      b = b.order('is_featured', { ascending: false })
           .order('display_order', { ascending: true })
           .order('created_at', { ascending: false });
  }

  const offset = q.offset ?? 0;
  const limit = q.limit ?? 24;
  const { data, count, error } = await b.range(offset, offset + limit - 1);
  if (error) console.error('[getProducts]', error.message);
  return { products: (data ?? []) as Product[], count: count ?? 0 };
}

export const getProductBySlug = cache(async (slug: string): Promise<Product | null> =>
  safe<Product | null>(null, async (sb) => {
    const { data } = await sb.from('products').select(PRODUCT_SELECT).eq('slug', slug).maybeSingle();
    return (data as Product) ?? null;
  }));

export async function getRelatedProducts(p: Product, limit = 4): Promise<Product[]> {
  if (!p.category_id) return [];
  return safe<Product[]>([], async (sb) => {
    const { data } = await sb.from('products').select(PRODUCT_SELECT)
      .eq('status', 'published').eq('category_id', p.category_id).neq('id', p.id).limit(limit);
    return (data ?? []) as Product[];
  });
}

/** Best sellers derived from real order data — never fabricated. */
export async function getBestSellers(limit = 8): Promise<Product[]> {
  return safe<Product[]>([], async (sb) => {
    const { data } = await sb.from('products').select(PRODUCT_SELECT)
      .eq('status', 'published')
      .order('units_sold', { ascending: false })
      .order('rating_count', { ascending: false })
      .limit(limit);
    return (data ?? []) as Product[];
  });
}

export async function getGiftSets(limit = 12): Promise<GiftSet[]> {
  return safe<GiftSet[]>([], async (sb) => {
    const { data } = await sb.from('gift_sets')
      .select('*, items:gift_set_items(product_id,quantity,product:products(id,name,slug))')
      .eq('is_published', true).order('sort_order').limit(limit);
    return (data ?? []) as GiftSet[];
  });
}

export const getGiftSetBySlug = cache(async (slug: string) =>
  safe<GiftSet | null>(null, async (sb) => {
    const { data } = await sb.from('gift_sets')
      .select('*, items:gift_set_items(product_id,quantity,product:products(id,name,slug,images:product_images(url,is_primary)))')
      .eq('slug', slug).maybeSingle();
    return (data as GiftSet) ?? null;
  }));

export async function getCollections(featuredOnly = false): Promise<Collection[]> {
  return safe<Collection[]>([], async (sb) => {
    let b = sb.from('collections').select('*').eq('is_published', true).order('display_order');
    if (featuredOnly) b = b.eq('is_featured', true);
    const { data } = await b;
    return (data ?? []) as Collection[];
  });
}

export async function getProductReviews(productId: string): Promise<Review[]> {
  return safe<Review[]>([], async (sb) => {
    const { data } = await sb.from('reviews').select('*')
      .eq('product_id', productId).eq('status', 'approved')
      .order('is_featured', { ascending: false }).order('created_at', { ascending: false });
    return (data ?? []) as Review[];
  });
}

export async function getFeaturedReviews(limit = 6): Promise<Review[]> {
  return safe<Review[]>([], async (sb) => {
    const { data } = await sb.from('reviews')
      .select('*, product:products(name,slug)')
      .eq('status', 'approved').gte('rating', 4)
      .order('is_featured', { ascending: false }).order('created_at', { ascending: false })
      .limit(limit);
    return (data ?? []) as Review[];
  });
}

/** Available units for a product/variant, honouring reservations. */
export function availableStock(p: Product, variantId?: string | null) {
  if (!p.track_inventory) return 999;
  const rows = p.inventory ?? [];
  const row = variantId
    ? rows.find((r) => r.variant_id === variantId)
    : rows.find((r) => r.variant_id === null) ?? rows[0];
  if (!row) return 0;
  return Math.max(row.stock - row.reserved, 0);
}

export function totalStock(p: Product) {
  if (!p.track_inventory) return 999;
  return (p.inventory ?? []).reduce((s, r) => s + Math.max(r.stock - r.reserved, 0), 0);
}

export function primaryImage(p: Pick<Product, 'images'>) {
  const imgs = [...(p.images ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order);
  return imgs[0]?.url ?? null;
}

export function sortedImages(p: Pick<Product, 'images'>) {
  return [...(p.images ?? [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order
  );
}
