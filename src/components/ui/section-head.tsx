import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function SectionHead({ kicker, title, subtitle, ctaLabel, ctaUrl }: {
  kicker?: string | null; title?: string | null; subtitle?: string | null;
  ctaLabel?: string | null; ctaUrl?: string | null;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:mb-12 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {kicker && (
          <span className="kicker mb-3">
            <span className="h-px w-8 bg-brass" aria-hidden />{kicker}
          </span>
        )}
        {title && <h2 className="text-3xl leading-[0.95] tracking-tight md:text-5xl">{title}</h2>}
        {subtitle && <p className="mt-3 max-w-xl text-sm leading-relaxed text-smoke md:text-base">{subtitle}</p>}
      </div>
      {ctaLabel && ctaUrl && (
        <Link href={ctaUrl} className="group inline-flex shrink-0 items-center gap-2 font-mono text-[11px] uppercase tracking-wideish text-brass">
          {ctaLabel}
          <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
