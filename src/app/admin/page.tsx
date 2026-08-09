import Link from 'next/link';
import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { formatPrice, formatDate, orderStatusLabel } from '@/lib/utils';
import { RevenueChart } from '@/components/admin/revenue-chart';
import { IndianRupee, ShoppingCart, Users, Package, TrendingUp, AlertTriangle, PackageX, RotateCcw } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const { db } = await requireAdmin();
  const [{ data: metrics }, { data: recentOrders }, { data: lowStock }] = await Promise.all([
    db.rpc('admin_dashboard_metrics', { days: 30 }),
    db.from('orders').select('id,order_number,customer_name,total,status,placed_at').order('placed_at', { ascending: false }).limit(8),
    db.from('inventory').select('stock,product:products(id,name,slug,low_stock_threshold)').lte('stock', 5).order('stock').limit(8),
  ]);

  const m = (metrics ?? {}) as any;

  const cards = [
    { label: 'Revenue (30d)', value: formatPrice(m.revenue ?? 0), Icon: IndianRupee },
    { label: 'Orders (30d)', value: String(m.orders ?? 0), Icon: ShoppingCart },
    { label: 'Avg order value', value: formatPrice(m.aov ?? 0), Icon: TrendingUp },
    { label: 'Units sold', value: String(m.units_sold ?? 0), Icon: Package },
    { label: 'Customers', value: String(m.customers ?? 0), Icon: Users },
    { label: 'Pending orders', value: String(m.pending_orders ?? 0), Icon: ShoppingCart, href: '/admin/orders' },
    { label: 'Low stock', value: String(m.low_stock ?? 0), Icon: AlertTriangle, href: '/admin/inventory' },
    { label: 'Out of stock', value: String(m.out_of_stock ?? 0), Icon: PackageX, href: '/admin/inventory' },
  ];

  return (
    <>
      <AdminHeader kicker="Live from the database" title="Dashboard" />
      <div className="space-y-8 p-5 md:p-8">
        <section className="grid grid-cols-2 gap-px bg-bone/10 lg:grid-cols-4">
          {cards.map(({ label, value, Icon, href }) => {
            const inner = (
              <div className="bg-ink p-5">
                <div className="flex items-start justify-between">
                  <p className="font-mono text-[9px] uppercase tracking-ultra text-smoke">{label}</p>
                  <Icon size={14} className="text-brass" aria-hidden />
                </div>
                <p className="mt-3 font-display text-2xl tracking-tight md:text-3xl">{value}</p>
              </div>
            );
            return href ? <Link key={label} href={href} className="hover:bg-ink-700">{inner}</Link> : <div key={label}>{inner}</div>;
          })}
        </section>

        <section className="border border-bone/15 bg-ink-800 p-5">
          <h2 className="mb-5 font-mono text-[10px] uppercase tracking-ultra text-brass">Revenue · last 30 days</h2>
          <RevenueChart data={m.daily ?? []} />
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="border border-bone/15">
            <div className="flex items-center justify-between border-b border-bone/15 px-4 py-3">
              <h2 className="font-mono text-[10px] uppercase tracking-ultra text-brass">Recent orders</h2>
              <Link href="/admin/orders" className="font-mono text-[9px] uppercase tracking-wideish text-brass">All →</Link>
            </div>
            {!recentOrders?.length ? <p className="p-5 text-sm text-smoke">No orders yet.</p> : (
              <ul className="divide-y divide-bone/10">
                {recentOrders.map((o: any) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-ink-800">
                      <span>
                        <span className="block font-mono text-[11px] text-bone">{o.order_number}</span>
                        <span className="font-mono text-[9px] uppercase tracking-wideish text-smoke">
                          {o.customer_name} · {formatDate(o.placed_at)}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block font-display text-sm">{formatPrice(o.total)}</span>
                        <span className="font-mono text-[9px] uppercase tracking-wideish text-brass">{orderStatusLabel(o.status)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border border-bone/15">
            <div className="flex items-center justify-between border-b border-bone/15 px-4 py-3">
              <h2 className="font-mono text-[10px] uppercase tracking-ultra text-brass">Needs restocking</h2>
              <Link href="/admin/inventory" className="font-mono text-[9px] uppercase tracking-wideish text-brass">Inventory →</Link>
            </div>
            {!lowStock?.length ? <p className="p-5 text-sm text-smoke">Everything is well stocked.</p> : (
              <ul className="divide-y divide-bone/10">
                {lowStock.map((r: any, i: number) => (
                  <li key={i} className="flex items-center justify-between px-4 py-3">
                    <span className="font-mono text-[11px]">{r.product?.name ?? '—'}</span>
                    <span className={`font-mono text-[11px] ${r.stock === 0 ? 'text-oxblood-600' : 'text-brass'}`}>
                      {r.stock === 0 ? 'Out of stock' : `${r.stock} left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <TopList title="Top products" rows={m.top_products ?? []} labelKey="name" />
          <TopList title="Top categories" rows={m.top_categories ?? []} labelKey="name" />
        </div>
      </div>
    </>
  );
}

function TopList({ title, rows, labelKey }: { title: string; rows: any[]; labelKey: string }) {
  const max = Math.max(...rows.map((r) => Number(r.revenue ?? 0)), 1);
  return (
    <section className="border border-bone/15">
      <h2 className="border-b border-bone/15 px-4 py-3 font-mono text-[10px] uppercase tracking-ultra text-brass">{title}</h2>
      {!rows.length ? <p className="p-5 text-sm text-smoke">No sales data yet.</p> : (
        <ul className="divide-y divide-bone/10">
          {rows.map((r, i) => (
            <li key={i} className="px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px]">{r[labelKey]}</span>
                <span className="font-mono text-[11px] text-brass">{formatPrice(r.revenue ?? 0)}</span>
              </div>
              <div className="mt-2 h-1 w-full bg-bone/10">
                <div className="h-full bg-brass" style={{ width: `${(Number(r.revenue ?? 0) / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
