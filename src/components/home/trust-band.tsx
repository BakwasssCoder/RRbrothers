import { ShieldCheck, Lock, Truck, RotateCcw, BadgeCheck, Headphones } from 'lucide-react';
import type { HomepageSection } from '@/lib/types';

const ICONS = [ShieldCheck, Lock, Truck, RotateCcw, BadgeCheck, Headphones];

export function TrustBand({ section }: { section: HomepageSection }) {
  const items: { title: string; copy: string }[] = section.config?.items ?? [];
  if (!items.length) return null;
  return (
    <section className="border-y border-bone/10 bg-ink-800">
      <div className="container-x py-14 md:py-20">
        <h2 className="mb-10 text-center text-2xl tracking-tight md:text-4xl">{section.title ?? 'WHY RR BROTHERS'}</h2>
        <div className="grid grid-cols-2 gap-px bg-bone/10 md:grid-cols-3 lg:grid-cols-6">
          {items.map((it, i) => {
            const Icon = ICONS[i % ICONS.length];
            return (
              <div key={it.title} className="flex flex-col items-center bg-ink-800 p-6 text-center">
                <Icon size={22} className="mb-3 text-brass" aria-hidden />
                <h3 className="font-display text-xs uppercase tracking-wideish">{it.title}</h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-smoke">{it.copy}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
