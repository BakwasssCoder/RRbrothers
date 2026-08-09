import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSettings } from '@/lib/queries';

const MAP: Record<string, { title: string; field: keyof Awaited<ReturnType<typeof getSettings>>; fallback: string }> = {
  shipping: { title: 'Shipping Policy', field: 'shipping_policy', fallback: 'Orders are dispatched within 24–48 hours. Standard delivery takes 5–7 working days; express takes 2–3. You will receive tracking details by email as soon as your parcel leaves us.' },
  returns: { title: 'Return Policy', field: 'return_policy', fallback: 'If something is not right, tell us within the return window shown at checkout. Items must be unused and in original packaging. Once we receive the item, refunds are issued to the original payment method.' },
  warranty: { title: 'Warranty', field: 'warranty_policy', fallback: 'Watches carry a manufacturer warranty against movement defects for the period listed on the product page. The warranty does not cover water damage, straps, glass, or normal wear.' },
  privacy: { title: 'Privacy Policy', field: 'privacy_policy', fallback: 'We collect only what we need to fulfil your order — name, contact details and address. We never sell your data. Payment details are handled by our payment provider and never stored on our servers.' },
  terms: { title: 'Terms of Service', field: 'terms', fallback: 'By placing an order you agree to our pricing, shipping and return terms as published on this site. Prices and availability may change without notice.' },
};

export async function generateStaticParams() {
  return Object.keys(MAP).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const entry = MAP[params.slug];
  if (!entry) return { title: 'Not found' };
  return { title: entry.title, alternates: { canonical: `/policies/${params.slug}` } };
}

export default async function PolicyPage({ params }: { params: { slug: string } }) {
  const entry = MAP[params.slug];
  if (!entry) notFound();
  const settings = await getSettings();
  const body = (settings[entry.field] as string | null) || entry.fallback;

  return (
    <article className="container-x max-w-3xl py-14 md:py-20">
      <span className="kicker mb-4">Policies</span>
      <h1 className="text-4xl tracking-tight md:text-6xl">{entry.title}</h1>
      <div className="mt-8 whitespace-pre-line text-base leading-relaxed text-bone/80">{body}</div>
      <p className="mt-10 border-t border-bone/10 pt-6 font-mono text-[10px] uppercase tracking-wideish text-smoke">
        Questions? {settings.email ? <a href={`mailto:${settings.email}`} className="text-brass">{settings.email}</a> : 'Get in touch.'}
      </p>
    </article>
  );
}
