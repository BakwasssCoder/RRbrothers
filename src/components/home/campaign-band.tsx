import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import type { HomepageSection, Product } from '@/lib/types';
import { ProductCard } from '@/components/product/product-card';

/** Editorial split band used for the Watch / Fragrance / Attar / Eyewear case files. */
export function CampaignBand({ section, products, flip = false }:
  { section: HomepageSection; products: Product[]; flip?: boolean }) {
  if (!products.length) return null;
  const image = section.config?.image as string | undefined;

  return (
    <section className="border-y border-bone/10 bg-ink-800">
      <div className={`grid lg:grid-cols-12 ${flip ? 'lg:[direction:rtl]' : ''}`}>
        <div className="relative min-h-[320px] lg:col-span-5 lg:min-h-[600px] lg:[direction:ltr]">
          {image ? (
            <Image src={image} alt="" fill sizes="(max-width:1024px) 100vw, 40vw" className="object-cover" />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(201,162,39,0.16),transparent_65%)]" />
          )}
          <div className="absolute inset-0 bg-halftone bg-halftone opacity-30" />
          <div className="absolute inset-0 flex flex-col justify-center p-8 md:p-14">
            <span className="kicker mb-4"><span className="h-px w-8 bg-brass" aria-hidden />{section.kicker}</span>
            <h2 className="text-4xl leading-[0.9] tracking-tight md:text-6xl">{section.title}</h2>
            {section.subtitle && (
              <p className="mt-5 max-w-sm font-serif text-lg italic leading-relaxed text-bone/70">{section.subtitle}</p>
            )}
            {section.cta_label && section.cta_url && (
              <Link href={section.cta_url} className="btn-ghost mt-8 self-start group">
                {section.cta_label}<ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:col-span-7 lg:[direction:ltr]">
          {products.slice(0, 4).map((p) => (
            <div key={p.id} className="border-l border-t border-bone/10 p-4 md:p-6">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
