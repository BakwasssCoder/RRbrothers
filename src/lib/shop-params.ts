import type { ProductQuery } from '@/lib/queries';

export interface ParsedShopParams {
  query: ProductQuery;
  page: number;
  rating: number | null;
  inStockOnly: boolean;
}

export const PAGE_SIZE = 24;

/** Turns URL search params into a ProductQuery. Shared by /shop, /c/[slug], /sale, /new. */
export function parseShopParams(
  sp: Record<string, string | string[] | undefined>,
  base: Partial<ProductQuery> = {}
): ParsedShopParams {
  const arr = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  const attrs: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(sp)) {
    if (k.startsWith('a_')) {
      const vals = arr(v);
      if (vals.length) attrs[k.slice(2)] = vals;
    }
  }

  let minPrice: number | undefined;
  let maxPrice: number | undefined;
  if (typeof sp.price === 'string' && sp.price.includes('-')) {
    const [lo, hi] = sp.price.split('-').map(Number);
    if (!Number.isNaN(lo)) minPrice = lo;
    if (!Number.isNaN(hi)) maxPrice = hi;
  }

  const cats = arr(sp.cat);
  const sortRaw = typeof sp.sort === 'string' ? sp.sort : 'featured';
  const sort = (['featured', 'newest', 'popular', 'price_asc', 'price_desc', 'discount'] as const)
    .includes(sortRaw as any) ? (sortRaw as ProductQuery['sort']) : 'featured';

  return {
    page,
    rating: sp.rating ? Number(sp.rating) : null,
    inStockOnly: sp.stock === '1',
    query: {
      ...base,
      categorySlug: cats.length === 1 ? cats[0] : base.categorySlug,
      onSale: sp.sale === '1' ? true : base.onSale,
      newArrival: sp.new === '1' ? true : base.newArrival,
      search: typeof sp.q === 'string' ? sp.q : base.search,
      attrs: Object.keys(attrs).length ? attrs : undefined,
      minPrice, maxPrice, sort,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    },
  };
}
