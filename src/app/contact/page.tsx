import type { Metadata } from 'next';
import { Mail, Phone, MessageCircle, MapPin } from 'lucide-react';
import { getSettings } from '@/lib/queries';

export const metadata: Metadata = { title: 'Contact', alternates: { canonical: '/contact' } };

export default async function ContactPage() {
  const s = await getSettings();
  const rows = [
    s.email && { Icon: Mail, label: 'Email', value: s.email, href: `mailto:${s.email}` },
    s.phone && { Icon: Phone, label: 'Phone', value: s.phone, href: `tel:${s.phone}` },
    s.whatsapp && { Icon: MessageCircle, label: 'WhatsApp', value: s.whatsapp, href: `https://wa.me/${s.whatsapp.replace(/\D/g, '')}` },
    s.address && { Icon: MapPin, label: 'Address', value: s.address, href: null },
  ].filter(Boolean) as { Icon: any; label: string; value: string; href: string | null }[];

  return (
    <div className="container-x max-w-3xl py-14 md:py-24">
      <span className="kicker mb-4">Talk to us</span>
      <h1 className="text-4xl tracking-tight md:text-7xl">Contact</h1>
      <p className="mt-4 max-w-lg font-serif text-lg italic text-bone/70">
        A human reads every message. Usually the same day.
      </p>
      <div className="mt-12 grid gap-px bg-bone/10 sm:grid-cols-2">
        {rows.map(({ Icon, label, value, href }) => (
          <div key={label} className="bg-ink p-6">
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-ultra text-brass">
              <Icon size={12} />{label}
            </p>
            {href ? (
              <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
                className="mt-2 block font-display text-lg uppercase tracking-tight hover:text-brass">{value}</a>
            ) : <p className="mt-2 text-sm leading-relaxed text-smoke">{value}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
