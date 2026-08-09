import Link from 'next/link';
import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader, Table, StatusPill } from '@/components/admin/ui';
import { formatPrice, formatDateTime, orderStatusLabel } from '@/lib/utils';
import { Search } from 'lucide-react';

export const dynamic = 'force-dynamic';

const STATUSES = ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded'];

export default async function AdminOrders({ searchParams }: { searchParams: { q?: string; status?: string } }) {
  const { db } = await requireAdmin();
  let q = db.from('orders').select('*').order('placed_at', { ascending: false }).limit(200);
  if (searchParams.q) q = q.or(`order_number.ilike.%${searchParams.q}%,email.ilike.%${searchParams.q}%,customer_name.ilike.%${searchParams.q}%,phone.ilike.%${searchParams.q}%`);
  if (searchParams.status) q = q.eq('status', searchParams.status);
  const { data: orders } = await q;

  return (
    <>
      <AdminHeader kicker="Sales" title="Orders" />
      <div className="p-5 md:p-8">
        <form className="mb-5 flex flex-wrap gap-2">
          <div className="flex min-w-[240px] flex-1 items-center border border-bone/20 bg-ink-800">
            <Search size={14} className="ml-3 text-smoke" aria-hidden />
            <label htmlFor="oq" className="sr-only">Search orders</label>
            <input id="oq" name="q" defaultValue={searchParams.q ?? ''} placeholder="Order number, email, phone or name"
              className="w-full bg-transparent px-3 py-2.5 text-sm focus:outline-none" />
          </div>
          <label htmlFor="ostatus" className="sr-only">Status</label>
          <select id="ostatus" name="status" defaultValue={searchParams.status ?? ''}
            className="border border-bone/20 bg-ink-800 px-3 py-2.5 font-mono text-[10px] uppercase tracking-wideish">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{orderStatusLabel(s)}</option>)}
          </select>
          <button className="btn-ghost btn-sm">Filter</button>
        </form>

        <Table head={['Order', 'Customer', 'Placed', 'Total', 'Payment', 'Status']}>
          {(orders ?? []).map((o: any) => (
            <tr key={o.id} className="cursor-pointer hover:bg-ink-800">
              <td className="px-4 py-3">
                <Link href={`/admin/orders/${o.id}`} className="font-mono text-[11px] text-brass">{o.order_number}</Link>
              </td>
              <td className="px-4 py-3">
                <span className="block font-mono text-[11px]">{o.customer_name}</span>
                <span className="font-mono text-[9px] text-smoke">{o.email}</span>
              </td>
              <td className="px-4 py-3 font-mono text-[10px] text-smoke">{formatDateTime(o.placed_at)}</td>
              <td className="px-4 py-3 font-mono text-[11px]">{formatPrice(o.total)}</td>
              <td className="px-4 py-3">
                <StatusPill value={o.payment_status} tone={['paid', 'cod_collected'].includes(o.payment_status) ? 'brass' : o.payment_status === 'failed' ? 'red' : 'muted'} />
              </td>
              <td className="px-4 py-3">
                <StatusPill value={o.status} tone={['cancelled', 'returned'].includes(o.status) ? 'red' : o.status === 'delivered' ? 'brass' : 'muted'} />
              </td>
            </tr>
          ))}
        </Table>
        {!orders?.length && <p className="mt-6 text-sm text-smoke">No orders match.</p>}
      </div>
    </>
  );
}
