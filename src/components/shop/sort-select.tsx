'use client';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

const OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'price_asc', label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
  { value: 'discount', label: 'Biggest Discount' },
];

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get('sort') ?? 'featured';

  return (
    <label className="flex items-center gap-2">
      <span className="sr-only">Sort products</span>
      <select value={current}
        onChange={(e) => {
          const next = new URLSearchParams(params.toString());
          next.set('sort', e.target.value); next.delete('page');
          router.push(`${pathname}?${next.toString()}`, { scroll: false });
        }}
        className="border border-bone/20 bg-ink-800 px-3 py-2 font-mono text-[10px] uppercase tracking-wideish text-bone focus:border-brass focus:outline-none">
        {OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
