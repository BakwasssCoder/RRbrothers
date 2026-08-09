import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader, Card } from '@/components/admin/ui';
import { RevenueChart } from '@/components/admin/revenue-chart';
import { formatPrice } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminAnalytics({ searchParams }: { searchParams: { days?: string } }) {
  const { db } = await requireAdmin();
  const days = Number(searchParams.days ?? 30);
  const [{ data: metrics }, { data: prev }] = await Promise.all([
    db.rpc('admin_dashboard_metrics', { days }),
    db.rpc('admin_dashboard_metrics', { days: days * 2 }),
  ]);
  const m = (metrics ?? {}) as any;
  const p = (prev ?? {}) as any;

  const delta = (cur: number, total: number) => {
    const previous = total - cur;
    if (!previous) return null;
    return Math.round(((cur - previous) / previous) * 100);
  };

  const cards = [
    { label: 'Revenue', value: formatPrice(m.revenue ?? 0), change: delta(Number(m.revenue ?? 0), Number(p.revenue ?? 0)) },
    { label: 'Orders', value: String(m.orders ?? 0), change: delta(Number(m.orders ?? 0), Number(p.orders ?? 0)) },
    { label: 'Avg order value', value: formatPrice(m.aov ?? 0), change: null },
    { label: 'Units sold', value: String(m.units_sold ?? 0), change: delta(Number(m.units_sold ?? 0), Number(p.units_sold ?? 0)) },
    { label: 'New customers', value: String(m.new_customers ?? 0), change: delta(Number(m.new_customers ?? 0), Number(p.new_customers ?? 0)) },
    { label: 'Returns open', value: String(m.returns ?? 0), change: null },
  ];

  return (
    <>
      <AdminHeader kicker="Overview" title="Analytics"
        action={
          <form className="flex gap-2">
            <label htmlFor="days" className="sr-only">Period</label>
            <select id="days" name="days" defaultValue={String(days)}
              className="border border-bone/20 bg-ink-800 px-3 py-2 font-mono text-[10px] uppercase tracking-wideish">
              {[7, 30, 90, 365].map((d) => <option key={d} value={d}>Last {d} days</option>)}
            </select>
            <button className="btn-ghost btn-sm">Apply</button>
          </form>
        } />

      <div className="space-y-8 p-5 md:p-8">
        <section className="grid grid-cols-2 gap-px bg-bone/10 lg:grid-cols-3">
          {cards.map((c) => (
            <div key={c.label} className="bg-ink p-5">
              <p className="font-mono text-[9px] uppercase tracking-ultra text-smoke">{c.label}</p>
              <p className="mt-3 font-display text-2xl tracking-tight">{c.value}</p>
              {c.change != null && (
                <p className={`mt-1 font-mono text-[10px] uppercase tracking-wideish ${c.change >= 0 ? 'text-brass' : 'text-oxblood-600'}`}>
                  {c.change >= 0 ? '+' : ''}{c.change}% vs previous period
                </p>
              )}
            </div>
          ))}
        </section>

        <Card>
          <h2 className="mb-5 font-mono text-[10px] uppercase tracking-ultra text-brass">Revenue trend</h2>
          <RevenueChart data={m.daily ?? []} />
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Top products</h2>
            <ul className="space-y-2">
              {(m.top_products ?? []).map((r: any, i: number) => (
                <li key={i} className="flex justify-between border-b border-bone/10 pb-2 last:border-0">
                  <span className="font-mono text-[11px]">{r.name}</span>
                  <span className="font-mono text-[11px] text-brass">{r.qty} sold · {formatPrice(r.revenue)}</span>
                </li>
              ))}
              {!(m.top_products ?? []).length && <p className="text-sm text-smoke">No sales in this period.</p>}
            </ul>
          </Card>
          <Card>
            <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Category performance</h2>
            <ul className="space-y-2">
              {(m.top_categories ?? []).map((r: any, i: number) => (
                <li key={i} className="flex justify-between border-b border-bone/10 pb-2 last:border-0">
                  <span className="font-mono text-[11px]">{r.name}</span>
                  <span className="font-mono text-[11px] text-brass">{formatPrice(r.revenue)}</span>
                </li>
              ))}
              {!(m.top_categories ?? []).length && <p className="text-sm text-smoke">No sales in this period.</p>}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
