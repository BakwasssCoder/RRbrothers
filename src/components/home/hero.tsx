import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Banner, HomepageSection } from '@/lib/types';

export function Hero({ section, banner }: { section?: HomepageSection; banner?: Banner | null }) {
  const kicker = banner?.kicker ?? section?.kicker ?? 'ISSUE #001';
  const headline = banner?.headline ?? section?.title ?? 'OWN YOUR MOMENT.';
  const sub = banner?.subheadline ?? section?.subtitle ?? 'Time. Scent. Style.';
  const cta1 = { label: banner?.cta_label ?? section?.cta_label ?? 'EXPLORE RR BROTHERS', url: banner?.cta_url ?? section?.cta_url ?? '/shop' };
  const cta2 = {
    label: banner?.cta2_label ?? section?.config?.cta2_label ?? 'SHOP NEW ARRIVALS',
    url: banner?.cta2_url ?? section?.config?.cta2_url ?? '/new',
  };
  const desktop = banner?.desktop_image_url ?? section?.config?.image;
  const mobile = banner?.mobile_image_url ?? desktop;

  return (
    <section className="relative min-h-[86vh] overflow-hidden border-b border-bone/10 md:min-h-[92vh]">
      {desktop ? (
        <>
          <Image src={desktop} alt="" fill priority sizes="100vw" className="hidden object-cover md:block" />
          <Image src={mobile!} alt="" fill priority sizes="100vw" className="object-cover md:hidden" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/30" />
        </>
      ) : (
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,rgba(201,162,39,0.18),transparent_60%)]" />
          <div className="absolute inset-0 bg-halftone bg-halftone opacity-40" />
        </div>
      )}

      {/* comic grid lines */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block">
        <div className="absolute left-1/2 top-0 h-full w-px bg-bone/[0.06]" />
        <div className="absolute left-3/4 top-0 h-full w-px bg-bone/[0.06]" />
        <div className="absolute inset-x-0 top-1/3 h-px bg-bone/[0.06]" />
      </div>

      <div className="container-x relative flex min-h-[86vh] flex-col justify-center py-24 md:min-h-[92vh]">
        <div className="max-w-3xl animate-fade-up">
          <span className="kicker mb-6"><span className="h-px w-10 bg-brass" aria-hidden />{kicker}</span>
          <h1 className="text-[13vw] leading-[0.85] tracking-tighter sm:text-7xl md:text-8xl lg:text-[7.5rem]">
            {headline}
          </h1>
          <p className="mt-6 max-w-md font-serif text-lg italic text-bone/80 md:text-2xl">{sub}</p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link href={cta1.url} className="btn-brass group">
              {cta1.label}<ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link href={cta2.url} className="btn-ghost">{cta2.label}</Link>
          </div>
        </div>

        <div className="absolute bottom-8 left-0 right-0">
          <div className="container-x flex items-end justify-between">
            <div className="flex gap-6 font-mono text-[10px] uppercase tracking-ultra text-smoke">
              <span>Watches</span><span className="text-brass">·</span>
              <span>Fragrance</span><span className="text-brass">·</span>
              <span>Attar</span><span className="hidden text-brass sm:inline">·</span>
              <span className="hidden sm:inline">Eyewear</span>
            </div>
            <span className="hidden font-mono text-[10px] uppercase tracking-ultra text-brass md:inline">
              Scroll ↓
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
