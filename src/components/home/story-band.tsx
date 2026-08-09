import Link from 'next/link';
import type { HomepageSection } from '@/lib/types';

export function StoryBand({ section }: { section: HomepageSection }) {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(201,162,39,0.10),transparent_60%)]" />
      <div className="container-x relative py-20 text-center md:py-32">
        <span className="kicker mb-6">{section.kicker ?? 'THE HOUSE'}</span>
        <h2 className="mx-auto max-w-3xl text-4xl leading-[0.95] tracking-tight md:text-7xl">
          {section.title ?? 'RR BROTHERS'}
        </h2>
        {section.subtitle && (
          <p className="mx-auto mt-8 max-w-2xl font-serif text-lg leading-relaxed text-bone/75 md:text-xl">
            {section.subtitle}
          </p>
        )}
        {section.cta_label && section.cta_url && (
          <Link href={section.cta_url} className="btn-ghost mt-10">{section.cta_label}</Link>
        )}
        <div className="mx-auto mt-14 flex max-w-2xl items-center justify-center gap-6 font-mono text-[10px] uppercase tracking-ultra text-brass md:gap-12">
          <span>Time</span><span className="h-px w-8 bg-brass/40" aria-hidden />
          <span>Scent</span><span className="h-px w-8 bg-brass/40" aria-hidden />
          <span>Style</span>
        </div>
      </div>
    </section>
  );
}
