'use client';
import { formatPrice } from '@/lib/utils';

interface Day { day: string; revenue: number; orders: number }

/** Dependency-free SVG chart — keeps the admin bundle small. */
export function RevenueChart({ data }: { data: Day[] }) {
  if (!data?.length) return <p className="text-sm text-smoke">No data yet.</p>;

  const w = 900, h = 220, pad = 28;
  const max = Math.max(...data.map((d) => Number(d.revenue)), 1);
  const step = (w - pad * 2) / Math.max(data.length - 1, 1);

  const points = data.map((d, i) => {
    const x = pad + i * step;
    const y = h - pad - (Number(d.revenue) / max) * (h - pad * 2);
    return { x, y, d };
  });

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L${points[points.length - 1].x.toFixed(1)},${h - pad} L${pad},${h - pad} Z`;
  const totalRevenue = data.reduce((s, d) => s + Number(d.revenue), 0);
  const totalOrders = data.reduce((s, d) => s + Number(d.orders), 0);

  return (
    <div>
      <div className="mb-4 flex gap-8">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-ultra text-smoke">Total</p>
          <p className="font-display text-xl text-brass">{formatPrice(totalRevenue)}</p>
        </div>
        <div>
          <p className="font-mono text-[9px] uppercase tracking-ultra text-smoke">Orders</p>
          <p className="font-display text-xl">{totalOrders}</p>
        </div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Revenue over the last 30 days">
        <defs>
          <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9A227" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#C9A227" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={pad} x2={w - pad} y1={pad + f * (h - pad * 2)} y2={pad + f * (h - pad * 2)}
            stroke="rgba(245,241,232,0.08)" strokeWidth="1" />
        ))}
        <path d={area} fill="url(#rev)" />
        <path d={line} fill="none" stroke="#C9A227" strokeWidth="2" />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="2.5" fill="#0B0B0C" stroke="#C9A227" strokeWidth="1.5">
            <title>{p.d.day}: {formatPrice(p.d.revenue)} · {p.d.orders} orders</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
