import Link from 'next/link';
import Image from 'next/image';
import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader, Table, StatusPill } from '@/components/admin/ui';
import { ProductRowActions } from '@/components/admin/product-row-actions';
import { formatPrice, effectivePrice } from '@/lib/utils';
import { Plus, Search } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminProducts({ searchParams }: { searchParams: { q?: string; status?: string; cat?: string } }) {
  const { db } = await requireAdmin();

  let q = db.from('products')
    .select('id,name,slug,sku,price,mrp,sale_price,status,is_featured,is_new_arrival,units_sold,category:categories(name),images:product_images(url,is_primary),inventory(stock,reserved,variant_id)')
    .order('created_at', { ascending: false }).limit(200);

  if (searchParams.q) q = q.or(`name.ilike.%${searchParams.q}%,sku.ilike.%${searchParams.q}%`);
  if (searchParams.status) q = q.eq('status', searchParams.status);

  const { data: products } = await q;
  const { data: categories } = await db.from('categories').select('id,name,slug').order('name');

  return (
    <>
      <AdminHeader kicker="Catalogue" title="Products"
        action={<Link href="/admin/products/new" className="btn-brass btn-sm"><Plus size={14} /> Add Product</Link>} />

      <div className="p-5 md:p-8">
        <form className="mb-5 flex flex-wrap gap-2">
          <div className="flex min-w-[240px] flex-1 items-center border border-bone/20 bg-ink-800">
            <Search size={14} className="ml-3 text-smoke" aria-hidden />
            <label htmlFor="q" className="sr-only">Search products</label>
            <input id="q" name="q" defaultValue={searchParams.q ?? ''} placeholder="Search by name or SKU"
              className="w-full bg-transparent px-3 py-2.5 text-sm focus:outline-none" />
          </div>
          <label htmlFor="status" className="sr-only">Status</label>
          <select id="status" name="status" defaultValue={searchParams.status ?? ''}
            className="border border-bone/20 bg-ink-800 px-3 py-2.5 font-mono text-[10px] uppercase tracking-wideish">
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <button className="btn-ghost btn-sm">Filter</button>
        </form>

        <Table head={['Product', 'Category', 'Price', 'Stock', 'Sold', 'Status', '']}>
          {(products ?? []).map((p: any) => {
            const img = p.images?.find((i: any) => i.is_primary)?.url ?? p.images?.[0]?.url;
            const stock = (p.inventory ?? []).reduce((s: number, r: any) => s + Math.max(r.stock - r.reserved, 0), 0);
            return (
              <tr key={p.id} className="hover:bg-ink-800">
                <td className="px-4 py-3">
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                    <span className="relative h-12 w-10 shrink-0 overflow-hidden border border-bone/15 bg-ink-800">
                      {img && <Image src={img} alt="" fill sizes="40px" className="object-cover" />}
                    </span>
                    <span>
                      <span className="block font-display text-sm uppercase tracking-tight hover:text-brass">{p.name}</span>
                      <span className="font-mono text-[9px] uppercase tracking-wideish text-smoke">{p.sku ?? '—'}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3 font-mono text-[10px] uppercase tracking-wideish text-smoke">{p.category?.name ?? '—'}</td>
                <td className="px-4 py-3">
                  <span className="font-mono text-[11px]">{formatPrice(effectivePrice(p))}</span>
                  {p.mrp > effectivePrice(p) && (
                    <span className="ml-2 font-mono text-[9px] text-smoke line-through">{formatPrice(p.mrp)}</span>
                  )}
                </td>
                <td className={`px-4 py-3 font-mono text-[11px] ${stock === 0 ? 'text-oxblood-600' : stock <= 3 ? 'text-brass' : 'text-bone'}`}>
                  {stock}
                </td>
                <td className="px-4 py-3 font-mono text-[11px] text-smoke">{p.units_sold}</td>
                <td className="px-4 py-3">
                  <StatusPill value={p.status} tone={p.status === 'published' ? 'brass' : 'muted'} />
                </td>
                <td className="px-4 py-3 text-right"><ProductRowActions id={p.id} slug={p.slug} /></td>
              </tr>
            );
          })}
        </Table>
        {!products?.length && <p className="mt-6 text-sm text-smoke">No products found.</p>}
      </div>
    </>
  );
}
