import Link from 'next/link';
import { Instagram, Facebook, Youtube, MessageCircle, Mail, Phone } from 'lucide-react';
import { Logo } from './logo';
import { NewsletterForm } from './newsletter-form';
import type { Category, SiteSettings } from '@/lib/types';

export function Footer({ settings, categories }: { settings: SiteSettings; categories: Category[] }) {
  const year = new Date().getFullYear();
  const socials = [
    { href: settings.instagram, Icon: Instagram, label: 'Instagram' },
    { href: settings.facebook, Icon: Facebook, label: 'Facebook' },
    { href: settings.youtube, Icon: Youtube, label: 'YouTube' },
    { href: settings.whatsapp ? `https://wa.me/${settings.whatsapp.replace(/\D/g, '')}` : null, Icon: MessageCircle, label: 'WhatsApp' },
  ].filter((s) => s.href);

  return (
    <footer className="mt-24 border-t border-bone/15 bg-ink-800 pb-24 lg:pb-0">
      <div className="container-x py-14 md:py-20">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <Logo />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-smoke">
              A house built on three signatures — the watch on your wrist, the scent in the room,
              and every detail in between.
            </p>
            <div className="mt-6 flex gap-3">
              {socials.map(({ href, Icon, label }) => (
                <a key={label} href={href!} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="border border-bone/20 p-2.5 text-bone/70 transition-colors hover:border-brass hover:text-brass">
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          <FooterCol title="Shop" links={[
            { label: 'All Products', href: '/shop' },
            ...categories.filter((c) => c.show_in_nav).slice(0, 5).map((c) => ({ label: c.name, href: `/c/${c.slug}` })),
            { label: 'New Arrivals', href: '/new' },
            { label: 'Sale', href: '/sale' },
          ]} />

          <FooterCol title="Account" links={[
            { label: 'My Account', href: '/account' },
            { label: 'My Orders', href: '/account/orders' },
            { label: 'Track Order', href: '/track' },
            { label: 'Wishlist', href: '/wishlist' },
            { label: 'Returns', href: '/account/returns' },
          ]} />

          <FooterCol title="Help" links={[
            { label: 'Shipping Policy', href: '/policies/shipping' },
            { label: 'Return Policy', href: '/policies/returns' },
            { label: 'Warranty', href: '/policies/warranty' },
            { label: 'Privacy Policy', href: '/policies/privacy' },
            { label: 'Terms of Service', href: '/policies/terms' },
            { label: 'Contact', href: '/contact' },
          ]} />

          <div className="md:col-span-2">
            <h3 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Newsletter</h3>
            <NewsletterForm compact />
            <div className="mt-6 space-y-2">
              {settings.email && (
                <a href={`mailto:${settings.email}`} className="flex items-center gap-2 text-xs text-smoke hover:text-brass">
                  <Mail size={12} />{settings.email}
                </a>
              )}
              {settings.phone && (
                <a href={`tel:${settings.phone}`} className="flex items-center gap-2 text-xs text-smoke hover:text-brass">
                  <Phone size={12} />{settings.phone}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-bone/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 md:flex-row">
          <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">
            © {year} {settings.brand_name}. All rights reserved.
          </p>
          <p className="font-mono text-[10px] uppercase tracking-ultra text-brass">{settings.tagline}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div className="md:col-span-2">
      <h3 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">{title}</h3>
      <ul className="space-y-2.5">
        {links.map((l) => (
          <li key={l.href + l.label}>
            <Link href={l.href} className="text-xs text-smoke transition-colors hover:text-bone">{l.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
