'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Search, X, TrendingUp, Clock } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Category } from '@/lib/types';
import { formatPrice, effectivePrice } from '@/lib/utils';

const RECENT_KEY = 'rr_recent_searches';
const TRENDING = ['Oud', 'Automatic', 'Aviator', 'Attar', 'Chronograph', 'Wallet'];

interface Suggestion {
  id: string; name: string; slug: string; price: number; sale_price: number | null;
  product_images: { url: string; is_primary: boolean }[];
}

export function SearchBox({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get('q') ?? '');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [focused, setFocused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    try { setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')); } catch {}
  }, []);

  useEffect(() => {
    clearTimeout(timer.current);
    if (value.trim().length < 2) { setSuggestions([]); return; }
    timer.current = setTimeout(async () => {
      const sb = createClient();
      if (!sb) return;
      const { data } = await sb.from('products')
        .select('id,name,slug,price,sale_price,product_images(url,is_primary)')
        .eq('status', 'published')
        .or(`name.ilike.%${value}%,sku.ilike.%${value}%,short_description.ilike.%${value}%`)
        .limit(6);
      setSuggestions((data ?? []) as unknown as Suggestion[]);
    }, 220);
    return () => clearTimeout(timer.current);
  }, [value]);

  function submit(term: string) {
    const t = term.trim();
    if (!t) return;
    const next = Array.from(new Set([t, ...recent])).slice(0, 6);
    setRecent(next);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setFocused(false);
    router.push(`/search?q=${encodeURIComponent(t)}`);
  }

  return (
    <div className="relative">
      <form onSubmit={(e) => { e.preventDefault(); submit(value); }} role="search">
        <label htmlFor="site-search" className="sr-only">Search products</label>
        <div className="flex items-center border border-bone/25 bg-ink-800 focus-within:border-brass">
          <Search size={16} className="ml-4 shrink-0 text-smoke" aria-hidden />
          <input id="site-search" type="search" value={value} autoComplete="off"
            onChange={(e) => setValue(e.target.value)} onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 180)}
            placeholder="Search watches, notes, frames, SKUs…"
            className="w-full bg-transparent px-3 py-3.5 text-sm text-bone placeholder:text-smoke focus:outline-none" />
          {value && (
            <button type="button" onClick={() => setValue('')} aria-label="Clear search" className="px-3 text-smoke hover:text-bone">
              <X size={15} />
            </button>
          )}
        </div>
      </form>

      {focused && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 max-h-[70vh] overflow-y-auto border border-bone/20 bg-ink-800 shadow-panel">
          {suggestions.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1.5 font-mono text-[9px] uppercase tracking-ultra text-brass">Products</p>
              {suggestions.map((s) => {
                const img = s.product_images?.find((i) => i.is_primary)?.url ?? s.product_images?.[0]?.url;
                return (
                  <Link key={s.id} href={`/product/${s.slug}`} onClick={() => setFocused(false)}
                    className="flex items-center gap-3 px-2 py-2 hover:bg-ink-700">
                    <span className="relative h-12 w-10 shrink-0 overflow-hidden border border-bone/15 bg-ink">
                      {img && <Image src={img} alt="" fill sizes="40px" className="object-cover" />}
                    </span>
                    <span className="flex-1 truncate font-display text-sm uppercase tracking-tight">{s.name}</span>
                    <span className="font-mono text-xs text-brass">{formatPrice(effectivePrice(s))}</span>
                  </Link>
                );
              })}
            </div>
          )}

          {value.trim().length < 2 && (
            <>
              {recent.length > 0 && (
                <Group title="Recent" icon={<Clock size={11} />}>
                  {recent.map((r) => (
                    <Chip key={r} onClick={() => submit(r)}>{r}</Chip>
                  ))}
                </Group>
              )}
              <Group title="Trending" icon={<TrendingUp size={11} />}>
                {TRENDING.map((t) => <Chip key={t} onClick={() => submit(t)}>{t}</Chip>)}
              </Group>
              <Group title="Categories">
                {categories.filter((c) => c.show_in_nav).map((c) => (
                  <Link key={c.id} href={`/c/${c.slug}`} onClick={() => setFocused(false)}
                    className="border border-bone/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wideish hover:border-brass hover:text-brass">
                    {c.name}
                  </Link>
                ))}
              </Group>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Group({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="border-t border-bone/10 p-3 first:border-0">
      <p className="mb-2 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-ultra text-brass">{icon}{title}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      className="border border-bone/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wideish text-bone/80 hover:border-brass hover:text-brass">
      {children}
    </button>
  );
}
