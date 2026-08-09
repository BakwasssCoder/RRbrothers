import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Stars({ value, count, size = 12, className }:
  { value: number; count?: number; size?: number; className?: string }) {
  return (
    <div className={cn('flex items-center gap-1', className)} aria-label={`Rated ${value} out of 5`}>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} width={size} height={size} aria-hidden
            className={i <= Math.round(value) ? 'fill-brass text-brass' : 'text-bone/25'} />
        ))}
      </div>
      {count != null && <span className="font-mono text-[10px] text-smoke">({count})</span>}
    </div>
  );
}
