import { formatPrice, discountPercent, cn } from '@/lib/utils';

export function Price({ price, mrp, size = 'md', className }:
  { price: number; mrp?: number | null; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const off = mrp ? discountPercent(mrp, price) : 0;
  const s = size === 'lg' ? 'text-2xl md:text-3xl' : size === 'sm' ? 'text-sm' : 'text-base';
  return (
    <div className={cn('flex flex-wrap items-baseline gap-2', className)}>
      <span className={cn('font-display tracking-tight text-bone', s)}>{formatPrice(price)}</span>
      {off > 0 && (
        <>
          <span className="font-mono text-xs text-smoke line-through">{formatPrice(mrp!)}</span>
          <span className="font-mono text-[10px] uppercase tracking-wideish text-brass">{off}% off</span>
        </>
      )}
    </div>
  );
}
