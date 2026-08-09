import Link from 'next/link';

export function EmptyState({ title, copy, ctaLabel, ctaUrl, icon }: {
  title: string; copy?: string; ctaLabel?: string; ctaUrl?: string; icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
      <div className="relative mb-8" aria-hidden>
        <div className="h-24 w-24 rotate-3 border-2 border-bone/25 bg-halftone bg-halftone" />
        <div className="absolute -right-3 -top-3 h-24 w-24 -rotate-3 border-2 border-brass/50" />
        {icon && <div className="absolute inset-0 flex items-center justify-center text-brass">{icon}</div>}
      </div>
      <h3 className="text-2xl tracking-tight md:text-3xl">{title}</h3>
      {copy && <p className="mt-3 max-w-sm text-sm text-smoke">{copy}</p>}
      {ctaLabel && ctaUrl && <Link href={ctaUrl} className="btn-primary mt-8">{ctaLabel}</Link>}
    </div>
  );
}
