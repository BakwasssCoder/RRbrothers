import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader, Table } from '@/components/admin/ui';
import { formatPrice, formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminCustomers({ searchParams }: { searchParams: { q?: string } }) {
  const { db } = await requireAdmin();

  let pq = db.from('profiles').select('id,full_name,email,phone,role,created_at,is_blocked')
    .eq('role', 'customer').order('created_at', { ascending: false }).limit(300);
  if (searchParams.q) pq = pq.or(`full_name.ilike.%${searchParams.q}%,email.ilike.%${searchParams.q}%,phone.ilike.%${searchParams.q}%`);

  const [{ data: customers }, { data: orders }, { data: wishes }] = await Promise.all([
    pq,
    db.from('orders').select('user_id,total,placed_at'),
    db.from('wishlists').select('user_id'),
  ]);

  const stats = new Map<string, { count: number; spend: number; last: string | null }>();
  for (const o of orders ?? []) {
    if (!o.user_id) continue;
    const s = stats.get(o.user_id) ?? { count: 0, spend: 0, last: null };
    s.count++; s.spend += Number(o.total);
    if (!s.last || o.placed_at > s.last) s.last = o.placed_at;
    stats.set(o.user_id, s);
  }
  const wishCount = new Map<string, number>();
  for (const w of wishes ?? []) wishCount.set(w.user_id, (wishCount.get(w.user_id) ?? 0) + 1);

  return (
    <>
      <AdminHeader kicker="Sales" title="Customers" />
      <div className="p-5 md:p-8">
        <form className="mb-5 flex gap-2">
          <label htmlFor="cq" className="sr-only">Search customers</label>
          <input id="cq" name="q" defaultValue={searchParams.q ?? ''} placeholder="Search by name, email or phone"
            className="input max-w-sm" />
          <button className="btn-ghost btn-sm">Search</button>
        </form>

        <Table head={['Customer', 'Contact', 'Orders', 'Total spend', 'Last order', 'Wishlist', 'Joined']}>
          {(customers ?? []).map((c: any) => {
            const s = stats.get(c.id) ?? { count: 0, spend: 0, last: null };
            return (
              <tr key={c.id} className="hover:bg-ink-800">
                <td className="px-4 py-3 font-mono text-[11px]">{c.full_name ?? '—'}</td>
                <td className="px-4 py-3">
                  <span className="block font-mono text-[10px] text-smoke">{c.email ?? '—'}</span>
                  <span className="font-mono text-[10px] text-smoke">{c.phone ?? ''}</span>
                </td>
                <td className="px-4 py-3 font-mono text-[11px]">{s.count}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-brass">{formatPrice(s.spend)}</td>
                <td className="px-4 py-3 font-mono text-[10px] text-smoke">{s.last ? formatDate(s.last) : '—'}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-smoke">{wishCount.get(c.id) ?? 0}</td>
                <td className="px-4 py-3 font-mono text-[10px] text-smoke">{formatDate(c.created_at)}</td>
              </tr>
            );
          })}
        </Table>
        {!customers?.length && <p className="mt-6 text-sm text-smoke">No customers yet.</p>}
      </div>
    </>
  );
}
