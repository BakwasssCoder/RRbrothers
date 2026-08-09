import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import type { HomepageSection } from '@/lib/types';

interface Tile { label: string; title: string; copy: string; cta: string; url: string; image?: string }

export function ShopTheWorld({ section }: { section: HomepageSection }) {
  const tiles: Tile[] = section.config?.tiles ?? [];
  if (!tiles.length) return null;

  return (
    <section className="border-y border-bone/10">
      <div className="container-x py-6">
        <span className="kicker"><span className="h-px w-8 bg-brass" aria-hidden />{section.kicker ?? 'THE FOUR HOUSES'}</span>
        <h2 className="mt-3 text-3xl tracking-tight md:text-5xl">{section.title ?? 'SHOP THE WORLD'}</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <Link key={t.url + i} href={t.url}
            className="group relative flex min-h-[380px] flex-col justify-end overflow-hidden border-t border-bone/10 p-7 sm:border-l md:min-h-[520px]">
            {t.image ? (
              <>
                <Image src={t.image} alt="" fill sizes="(max-width:640px) 100vw, 25vw"
                  className="object-cover opacity-45 transition-all duration-700 group-hover:scale-105 group-hover:opacity-60" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-transparent" />
              </>
            ) : (
              <div className="absolute inset-0 bg-halftone bg-halftone opacity-50 transition-opacity group-hover:opacity-90" />
            )}
            <div className="absolute inset-0 bg-brass/0 transition-colors duration-500 group-hover:bg-brass/[0.07]" />

            <span className="relative font-mono text-[10px] uppercase tracking-ultra text-brass">
              {String(i + 1).padStart(2, '0')} / {t.label}
            </span>
            <h3 className="relative mt-3 text-4xl leading-none tracking-tight md:text-5xl">{t.title}</h3>
            <p className="relative mt-3 font-serif text-base italic text-bone/70">{t.copy}</p>
            <span className="relative mt-6 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wideish text-bone">
              {t.cta}
              <ArrowUpRight size={14} className="text-brass transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
