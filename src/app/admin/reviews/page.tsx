import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader, Table } from '@/components/admin/ui';
import { ReviewActions } from '@/components/admin/review-actions';
import { Stars } from '@/components/ui/stars';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminReviews({ searchParams }: { searchParams: { status?: string } }) {
  const { db } = await requireAdmin();
  let q = db.from('reviews').select('*, product:products(name,slug)').order('created_at', { ascending: false }).limit(200);
  if (searchParams.status) q = q.eq('status', searchParams.status);
  const { data: reviews } = await q;

  return (
    <>
      <AdminHeader kicker="Sales" title="Reviews" />
      <div className="p-5 md:p-8">
        <form className="mb-5 flex gap-2">
          <label htmlFor="rs" className="sr-only">Status</label>
          <select id="rs" name="status" defaultValue={searchParams.status ?? ''}
            className="border border-bone/20 bg-ink-800 px-3 py-2.5 font-mono text-[10px] uppercase tracking-wideish">
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <button className="btn-ghost btn-sm">Filter</button>
        </form>

        <Table head={['Product', 'Rating', 'Review', 'Author', 'Date', 'Status', '']}>
          {(reviews ?? []).map((r: any) => (
            <tr key={r.id} className="hover:bg-ink-800">
              <td className="px-4 py-3 font-mono text-[10px]">{r.product?.name ?? '—'}</td>
              <td className="px-4 py-3"><Stars value={r.rating} /></td>
              <td className="max-w-xs px-4 py-3">
                {r.title && <span className="block font-display text-xs uppercase tracking-tight">{r.title}</span>}
                <span className="line-clamp-2 font-mono text-[10px] text-smoke">{r.body ?? '—'}</span>
              </td>
              <td className="px-4 py-3 font-mono text-[10px] text-smoke">{r.author_name}</td>
              <td className="px-4 py-3 font-mono text-[10px] text-smoke">{formatDate(r.created_at)}</td>
              <td className="px-4 py-3">
                <span className={`badge ${r.status === 'approved' ? 'border-brass text-brass' : r.status === 'rejected' ? 'border-oxblood text-oxblood-600' : 'border-smoke text-smoke'}`}>
                  {r.status}
                </span>
              </td>
              <td className="px-4 py-3"><ReviewActions review={r} /></td>
            </tr>
          ))}
        </Table>
        {!reviews?.length && <p className="mt-6 text-sm text-smoke">No reviews yet.</p>}
      </div>
    </>
  );
}
