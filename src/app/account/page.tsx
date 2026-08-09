import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { formatPrice, formatDate, orderStatusLabel } from '@/lib/utils';

export default async function AccountPage() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: profile }, { data: orders }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', user!.id).single(),
    sb.from('orders').select('id,order_number,status,total,placed_at').eq('user_id', user!.id)
      .order('placed_at', { ascending: false }).limit(3),
  ]);

  const spend = (orders ?? []).reduce((s, o) => s + Number(o.total), 0);

  return (
    <div className="space-y-10">
      <section className="grid gap-px bg-bone/10 sm:grid-cols-3">
        {[
          { label: 'Orders', value: String(orders?.length ?? 0) },
          { label: 'Recent spend', value: formatPrice(spend) },
          { label: 'Member since', value: formatDate(profile?.created_at) },
        ].map((s) => (
          <div key={s.label} className="bg-ink p-5">
            <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{s.label}</p>
            <p className="mt-2 font-display text-2xl text-brass">{s.value}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-mono text-[10px] uppercase tracking-ultra text-brass">Recent orders</h2>
          <Link href="/account/orders" className="font-mono text-[10px] uppercase tracking-wideish text-brass">View all →</Link>
        </div>
        {!orders?.length ? (
          <p className="text-sm text-smoke">No orders yet. <Link href="/shop" className="text-brass">Start shopping →</Link></p>
        ) : (
          <ul className="divide-y divide-bone/10 border-y border-bone/10">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/order/${o.order_number}`} className="flex items-center justify-between py-4 hover:text-brass">
                  <span>
                    <span className="block font-display text-sm tracking-tight">{o.order_number}</span>
                    <span className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{formatDate(o.placed_at)}</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-display text-sm">{formatPrice(o.total)}</span>
                    <span className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{orderStatusLabel(o.status)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
