import type { Metadata } from 'next';
import Link from 'next/link';
import { getSettings } from '@/lib/queries';

export const metadata: Metadata = {
  title: 'The House',
  description: 'The story behind RR BROTHERS — a single-house lifestyle brand built on time, scent and style.',
  alternates: { canonical: '/about' },
};

export default async function AboutPage() {
  const s = await getSettings();
  return (
    <article className="container-x max-w-3xl py-14 md:py-24">
      <span className="kicker mb-4">Issue #001 · The House</span>
      <h1 className="text-5xl leading-[0.9] tracking-tight md:text-8xl">{s.brand_name}</h1>
      <p className="mt-6 font-serif text-xl italic text-brass">{s.tagline}</p>

      <div className="mt-12 space-y-6 text-base leading-relaxed text-bone/80">
        <p>
          We started with one idea: that the things you wear every day should feel like they were chosen,
          not bought. A watch marks your time. A fragrance marks the room. The rest is detail — and detail
          is the whole point.
        </p>
        <p>
          RR BROTHERS is a single house, not a marketplace. Every piece here is sourced, checked and sold
          by us. That means one standard, one price, and one place to go when something is wrong.
        </p>
        <p>
          The catalogue is organised the way we think about getting dressed: <strong className="text-bone">TIME</strong> for
          the watches, <strong className="text-bone">SCENT</strong> for the perfumes, <strong className="text-bone">TRADITION</strong> for
          the attars pressed the old way in Kannauj, and <strong className="text-bone">STYLE</strong> for everything that
          finishes the look.
        </p>
      </div>

      <div className="mt-14 flex flex-wrap gap-3">
        <Link href="/shop" className="btn-primary">Explore the Archive</Link>
        <Link href="/contact" className="btn-ghost">Talk to Us</Link>
      </div>
    </article>
  );
}
