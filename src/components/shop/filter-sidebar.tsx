'use client';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useState, useTransition } from 'react';
import { SlidersHorizontal, X, Check, ChevronDown } from 'lucide-react';
import type { Category, CategoryAttribute } from '@/lib/types';
import { cn } from '@/lib/utils';

export interface FilterConfig {
  categories: Category[];
  attributes: CategoryAttribute[];   // already scoped to the active category
  priceMax: number;
}

export function FilterSidebar({ config }: { config: FilterConfig }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <>
      <button onClick={() => setMobileOpen(true)}
        className="btn-ghost btn-sm w-full lg:hidden">
        <SlidersHorizontal size={14} /> Filters
      </button>

      <aside className="hidden lg:block">
        <FilterBody config={config} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[120] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-ink/80 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] animate-fade-up overflow-y-auto border-t-2 border-bone/25 bg-ink-800">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-bone/10 bg-ink-800 px-5 py-4">
              <h2 className="font-display uppercase tracking-wideish">Filters</h2>
              <button onClick={() => setMobileOpen(false)} aria-label="Close filters"><X size={20} /></button>
            </div>
            <div className="p-5"><FilterBody config={config} onApply={() => setMobileOpen(false)} /></div>
          </div>
        </div>
      )}
    </>
  );
}

function FilterBody({ config, onApply }: { config: FilterConfig; onApply?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  const set = (key: string, value: string | null, multi = false) => {
    const next = new URLSearchParams(params.toString());
    if (multi) {
      const current = next.getAll(key);
      next.delete(key);
      const updated = current.includes(value!) ? current.filter((v) => v !== value!) : [...current, value!];
      updated.forEach((v) => next.append(key, v));
    } else if (value == null) next.delete(key);
    else next.set(key, value);
    next.delete('page');
    startTransition(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
    onApply?.();
  };

  const active = Array.from(params.entries()).filter(([k]) => !['sort', 'page', 'q'].includes(k));

  return (
    <div className="space-y-6">
      {active.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="label mb-0">Active</span>
            <button onClick={() => startTransition(() => router.push(pathname))}
              className="font-mono text-[10px] uppercase tracking-wideish text-brass">Clear all</button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {active.map(([k, v]) => (
              <button key={k + v} onClick={() => set(k, v, true)}
                className="inline-flex items-center gap-1.5 border border-bone/25 px-2 py-1 font-mono text-[9px] uppercase tracking-wideish">
                {v}<X size={10} />
              </button>
            ))}
          </div>
        </div>
      )}

      {config.categories.length > 0 && (
        <Group title="Category" defaultOpen>
          {config.categories.map((c) => (
            <Option key={c.id} label={c.name}
              checked={params.getAll('cat').includes(c.slug)}
              onChange={() => set('cat', c.slug, true)} />
          ))}
        </Group>
      )}

      <Group title="Price" defaultOpen>
        <div className="space-y-1">
          {[[0, 999], [999, 1999], [1999, 2999], [2999, 4999], [4999, config.priceMax || 99999]].map(([lo, hi]) => {
            const val = `${lo}-${hi}`;
            return (
              <Option key={val} label={`₹${lo.toLocaleString('en-IN')} – ₹${hi.toLocaleString('en-IN')}`}
                checked={params.get('price') === val}
                onChange={() => set('price', params.get('price') === val ? null : val)} />
            );
          })}
        </div>
      </Group>

      <Group title="Availability">
        <Option label="In stock only" checked={params.get('stock') === '1'}
          onChange={() => set('stock', params.get('stock') === '1' ? null : '1')} />
        <Option label="On sale" checked={params.get('sale') === '1'}
          onChange={() => set('sale', params.get('sale') === '1' ? null : '1')} />
        <Option label="New arrivals" checked={params.get('new') === '1'}
          onChange={() => set('new', params.get('new') === '1' ? null : '1')} />
      </Group>

      {/* Category-aware attribute filters — driven entirely by category_attributes rows. */}
      {config.attributes.filter((a) => a.is_filterable && a.options?.length).map((a) => (
        <Group key={a.id} title={a.label}>
          {a.options.map((o) => (
            <Option key={o} label={o}
              checked={params.getAll(`a_${a.key}`).includes(o)}
              onChange={() => set(`a_${a.key}`, o, true)} />
          ))}
        </Group>
      ))}

      <Group title="Rating">
        {[4, 3].map((r) => (
          <Option key={r} label={`${r}★ & above`} checked={params.get('rating') === String(r)}
            onChange={() => set('rating', params.get('rating') === String(r) ? null : String(r))} />
        ))}
      </Group>
    </div>
  );
}

function Group({ title, children, defaultOpen = false }:
  { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-bone/10 pb-4">
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex w-full items-center justify-between py-2 font-mono text-[10px] uppercase tracking-ultra text-brass">
        {title}
        <ChevronDown size={13} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="mt-2 space-y-1">{children}</div>}
    </div>
  );
}

function Option({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1 text-xs text-bone/80 hover:text-bone">
      <span className={cn('flex h-4 w-4 shrink-0 items-center justify-center border transition-colors',
        checked ? 'border-brass bg-brass text-ink' : 'border-bone/30')}>
        {checked && <Check size={11} strokeWidth={3} />}
      </span>
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      {label}
    </label>
  );
}
