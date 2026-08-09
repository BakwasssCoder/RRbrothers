import Link from 'next/link';
import { cn } from '@/lib/utils';

export function Logo({ className, sub = true }: { className?: string; sub?: boolean }) {
  return (
    <Link href="/" aria-label="RR BROTHERS — home" className={cn('group inline-flex flex-col leading-none', className)}>
      <span className="font-display text-xl tracking-[0.18em] text-bone transition-colors group-hover:text-brass md:text-2xl">
        RR<span className="text-brass">·</span>BROTHERS
      </span>
      {sub && (
        <span className="mt-1 font-mono text-[8px] uppercase tracking-ultra text-smoke">
          Time · Scent · Style
        </span>
      )}
    </Link>
  );
}
