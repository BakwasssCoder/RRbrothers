'use client';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ page, pageCount }: { page: number; pageCount: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  if (pageCount <= 1) return null;

  const go = (p: number) => {
    const next = new URLSearchParams(params.toString());
    next.set('page', String(p));
    router.push(`${pathname}?${next.toString()}`);
  };

  const pages = Array.from({ length: pageCount }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1);

  return (
    <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-1.5">
      <button onClick={() => go(page - 1)} disabled={page <= 1} aria-label="Previous page"
        className="border border-bone/20 p-2.5 disabled:opacity-30 hover:border-brass"><ChevronLeft size={14} /></button>
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 font-mono text-[10px] text-smoke">…</span>}
          <button onClick={() => go(p)} aria-current={p === page ? 'page' : undefined}
            className={`min-w-10 border px-3 py-2 font-mono text-[11px] ${
              p === page ? 'border-brass bg-brass text-ink' : 'border-bone/20 text-bone hover:border-bone'}`}>
            {p}
          </button>
        </span>
      ))}
      <button onClick={() => go(page + 1)} disabled={page >= pageCount} aria-label="Next page"
        className="border border-bone/20 p-2.5 disabled:opacity-30 hover:border-brass"><ChevronRight size={14} /></button>
    </nav>
  );
}
