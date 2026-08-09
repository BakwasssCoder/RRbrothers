import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader, Table } from '@/components/admin/ui';
import { StockAdjuster } from '@/components/admin/stock-adjuster';
import { formatDateTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminInventory() {
  const { db } = await requireAdmin();
  const [{ data: rows }, { data: movements }] = await Promise.all([
    db.from('inventory')
      .select('*, product:products(id,name,sku,low_stock_threshold), variant:product_variants(id,name,sku)')
      .order('stock'),
    db.from('inventory_movements')
      .select('*, product:products(name)').order('created_at', { ascending: false }).limit(40),
  ]);

  return (
    <>
      <AdminHeader kicker="Catalogue" title="Inventory" />
      <div className="space-y-8 p-5 md:p-8">
        <Table head={['Product', 'Variant', 'SKU', 'Stock', 'Reserved', 'Available', 'Sold', 'Status', 'Adjust']}>
          {(rows ?? []).map((r: any) => {
            const available = Math.max(r.stock - r.reserved, 0);
            const threshold = r.product?.low_stock_threshold ?? 3;
            const state = available === 0 ? 'Out of stock' : available <= threshold ? 'Low stock' : 'In stock';
            return (
              <tr key={r.id} className="hover:bg-ink-800">
                <td className="px-4 py-3 font-mono text-[11px]">{r.product?.name ?? '—'}</td>
                <td className="px-4 py-3 font-mono text-[10px] text-smoke">{r.variant?.name ?? '—'}</td>
                <td className="px-4 py-3 font-mono text-[10px] text-smoke">{r.variant?.sku ?? r.product?.sku ?? '—'}</td>
                <td className="px-4 py-3 font-mono text-[11px]">{r.stock}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-smoke">{r.reserved}</td>
                <td className="px-4 py-3 font-mono text-[11px]">{available}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-smoke">{r.sold}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${available === 0 ? 'border-oxblood text-oxblood-600' : available <= threshold ? 'border-brass text-brass' : 'border-smoke text-smoke'}`}>
                    {state}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <StockAdjuster productId={r.product_id} variantId={r.variant_id} current={r.stock} />
                </td>
              </tr>
            );
          })}
        </Table>

        <section>
          <h2 className="mb-3 font-mono text-[10px] uppercase tracking-ultra text-brass">Adjustment history</h2>
          <Table head={['When', 'Product', 'Old', 'New', 'Δ', 'Reason', 'Note']}>
            {(movements ?? []).map((m: any) => (
              <tr key={m.id}>
                <td className="px-4 py-2.5 font-mono text-[10px] text-smoke">{formatDateTime(m.created_at)}</td>
                <td className="px-4 py-2.5 font-mono text-[10px]">{m.product?.name ?? '—'}</td>
                <td className="px-4 py-2.5 font-mono text-[10px] text-smoke">{m.old_stock}</td>
                <td className="px-4 py-2.5 font-mono text-[10px]">{m.new_stock}</td>
                <td className={`px-4 py-2.5 font-mono text-[10px] ${m.delta < 0 ? 'text-oxblood-600' : 'text-brass'}`}>
                  {m.delta > 0 ? '+' : ''}{m.delta}
                </td>
                <td className="px-4 py-2.5 font-mono text-[10px] text-smoke">{m.reason}</td>
                <td className="px-4 py-2.5 font-mono text-[10px] text-smoke">{m.note ?? '—'}</td>
              </tr>
            ))}
          </Table>
        </section>
      </div>
    </>
  );
}
