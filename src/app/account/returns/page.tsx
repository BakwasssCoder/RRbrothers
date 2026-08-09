import { createClient } from '@/lib/supabase/server';
import { formatDate, titleCase, formatPrice } from '@/lib/utils';
import { EmptyState } from '@/components/ui/empty-state';
import { ReturnRequestForm } from '@/components/shop/return-request-form';

export default async function ReturnsPage() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: returns }, { data: settings }, { data: orders }] = await Promise.all([
    sb.from('returns').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }),
    sb.from('site_settings').select('return_window_days').eq('id', true).single(),
    sb.from('orders').select('id,order_number,status,delivered_at,placed_at')
      .eq('user_id', user!.id).eq('status', 'delivered').order('placed_at', { ascending: false }).limit(20),
  ]);

  const windowDays = settings?.return_window_days ?? 7;
  const eligible = (orders ?? []).filter((o) => {
    const base = o.delivered_at ?? o.placed_at;
    return (Date.now() - new Date(base).getTime()) / 86400000 <= windowDays;
  });

  return (
    <div className="space-y-10">
      <section>
        <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Your returns</h2>
        {!returns?.length ? (
          <p className="text-sm text-smoke">No return requests yet.</p>
        ) : (
          <ul className="divide-y divide-bone/10 border-y border-bone/10">
            {returns.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-4">
                <span>
                  <span className="block font-display text-sm uppercase tracking-tight">{titleCase(r.reason)}</span>
                  <span className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{formatDate(r.created_at)}</span>
                </span>
                <span className="text-right">
                  <span className="badge border-brass text-brass">{titleCase(r.status)}</span>
                  {r.refund_amount && <span className="mt-1 block font-mono text-[10px] text-smoke">{formatPrice(r.refund_amount)}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-mono text-[10px] uppercase tracking-ultra text-brass">Request a return</h2>
        <p className="mb-4 text-xs text-smoke">Returns are accepted within {windowDays} days of delivery.</p>
        {eligible.length === 0
          ? <EmptyState title="Nothing eligible right now." copy={`Delivered orders can be returned within ${windowDays} days.`} />
          : <ReturnRequestForm orders={eligible} userId={user!.id} />}
      </section>
    </div>
  );
}
