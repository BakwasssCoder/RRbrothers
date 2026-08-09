'use client';
import { cn } from '@/lib/utils';

export function AdminHeader({ title, kicker, action }: { title: string; kicker?: string; action?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-bone/10 px-5 py-6 md:px-8">
      <div>
        {kicker && <span className="kicker mb-2">{kicker}</span>}
        <h1 className="text-2xl tracking-tight md:text-3xl">{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('border border-bone/15 bg-ink-800 p-5', className)}>{children}</div>;
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-4">
      <span className="label">{label}</span>
      {children}
      {hint && <p className="mt-1 font-mono text-[9px] uppercase tracking-wideish text-smoke">{hint}</p>}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="mb-3 flex cursor-pointer items-center gap-3">
      <span onClick={() => onChange(!checked)}
        className={cn('relative h-5 w-9 shrink-0 border transition-colors', checked ? 'border-brass bg-brass' : 'border-bone/30 bg-ink')}>
        <span className={cn('absolute top-0.5 h-3.5 w-3.5 transition-all', checked ? 'left-[18px] bg-ink' : 'left-0.5 bg-bone/60')} />
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span className="font-mono text-[10px] uppercase tracking-wideish text-bone/85">{label}</span>
    </label>
  );
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto border border-bone/15">
      <table className="w-full min-w-[640px] text-left">
        <thead className="border-b border-bone/15 bg-ink-800">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-mono text-[9px] uppercase tracking-ultra text-brass">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-bone/10">{children}</tbody>
      </table>
    </div>
  );
}

export function StatusPill({ value, tone = 'brass' }: { value: string; tone?: 'brass' | 'red' | 'muted' }) {
  const cls = tone === 'red' ? 'border-oxblood text-oxblood-600'
    : tone === 'muted' ? 'border-smoke text-smoke' : 'border-brass text-brass';
  return <span className={cn('badge', cls)}>{value.replace(/_/g, ' ')}</span>;
}
