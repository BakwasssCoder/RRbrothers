'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useWishlist } from '@/components/providers/wishlist-provider';
import { ProductCard } from '@/components/product/product-card';
import { EmptyState } from '@/components/ui/empty-state';
import type { Product } from '@/lib/types';

export function WishlistView() {
  const { ids, hydrated } = useWishlist();
  const [products, setProducts] = useState<Product[] | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!ids.length) { setProducts([]); return; }
    const sb = createClient();
    if (!sb) { setProducts([]); return; }
    sb.from('products')
      .select(`*, category:categories(id,name,slug,kind),
               images:product_images(id,url,alt,sort_order,is_primary),
               variants:product_variants(id,name,option_type,option_value,sku,price,mrp,sale_price,image_url,sort_order,is_active),
               inventory(id,product_id,variant_id,stock,reserved,sold)`)
      .in('id', ids).eq('status', 'published')
      .then(({ data }) => setProducts((data ?? []) as unknown as Product[]));
  }, [ids, hydrated]);

  if (!hydrated || products === null) {
    return (
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-[4/5]" />)}
      </div>
    );
  }

  if (!products.length) {
    return <EmptyState title="Nothing saved yet."
      copy="Tap the heart on anything you like — it'll wait for you here."
      ctaLabel="Browse the Archive" ctaUrl="/shop" />;
  }

  return (
    <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 md:gap-x-6">
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
