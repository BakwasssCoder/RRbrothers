import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader, Table } from '@/components/admin/ui';
import { ReturnActions } from '@/components/admin/return-actions';
import { formatDate, titleCase, formatPrice } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminReturns() {
  const { db } = await requireAdmin();
  const { data: returns } = await db.from('returns')
    .select('*, order:orders(order_number,customer_name,email,total)')
    .order('created_at', { ascending: false });

  return (
    <>
      <AdminHeader kicker="Sales" title="Returns" />
      <div className="p-5 md:p-8">
        <Table head={['Order', 'Customer', 'Reason', 'Requested', 'Refund', 'Status', '']}>
          {(returns ?? []).map((r: any) => (
            <tr key={r.id} className="hover:bg-ink-800">
              <td className="px-4 py-3 font-mono text-[11px] text-brass">{r.order?.order_number ?? '—'}</td>
              <td className="px-4 py-3 font-mono text-[10px]">{r.order?.customer_name ?? '—'}</td>
              <td className="max-w-xs px-4 py-3">
                <span className="block font-mono text-[10px]">{titleCase(r.reason)}</span>
                <span className="line-clamp-2 font-mono text-[9px] text-smoke">{r.description ?? ''}</span>
              </td>
              <td className="px-4 py-3 font-mono text-[10px] text-smoke">{formatDate(r.created_at)}</td>
              <td className="px-4 py-3 font-mono text-[10px]">{r.refund_amount ? formatPrice(r.refund_amount) : '—'}</td>
              <td className="px-4 py-3"><span className="badge border-brass text-brass">{titleCase(r.status)}</span></td>
              <td className="px-4 py-3"><ReturnActions ret={r} /></td>
            </tr>
          ))}
        </Table>
        {!returns?.length && <p className="mt-6 text-sm text-smoke">No return requests.</p>}
      </div>
    </>
  );
}
