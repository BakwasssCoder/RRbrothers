import type { HomepageSection } from '@/lib/types';
import { NewsletterForm } from '@/components/layout/newsletter-form';

export function NewsletterBand({ section }: { section: HomepageSection }) {
  return (
    <section className="border-t border-bone/10 bg-ink-800">
      <div className="container-x py-16 text-center md:py-24">
        <span className="kicker mb-5">{section.kicker ?? 'JOIN THE HOUSE'}</span>
        <h2 className="mx-auto max-w-2xl text-3xl leading-tight tracking-tight md:text-5xl">
          {section.title ?? 'ENTER THE RR BROTHERS WORLD'}
        </h2>
        {section.subtitle && <p className="mx-auto mt-4 max-w-md text-sm text-smoke">{section.subtitle}</p>}
        {section.config?.offer && (
          <p className="mt-3 font-mono text-[10px] uppercase tracking-ultra text-brass">{section.config.offer}</p>
        )}
        <div className="mt-8"><NewsletterForm /></div>
      </div>
    </section>
  );
}
