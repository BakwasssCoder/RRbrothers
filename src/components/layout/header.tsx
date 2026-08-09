'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Search, Heart, User, ShoppingBag, Menu, X, ChevronDown } from 'lucide-react';
import { Logo } from './logo';
import { useCart } from '@/components/providers/cart-provider';
import { useWishlist } from '@/components/providers/wishlist-provider';
import type { Category } from '@/lib/types';
import { cn } from '@/lib/utils';

const STATIC_LINKS = [
  { label: 'New', href: '/new' },
  { label: 'Gifting', href: '/gifting' },
  { label: 'Sale', href: '/sale', accent: true },
];

export function Header({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { count, openCart } = useCart();
  const { ids } = useWishlist();
  const pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const nav = categories.filter((c) => c.show_in_nav && c.slug !== 'gifting');

  return (
    <header className={cn('sticky top-0 z-50 transition-colors duration-300',
      scrolled ? 'border-b border-bone/10 bg-ink/95 backdrop-blur-xl' : 'bg-ink')}>
      <div className="container-x flex h-16 items-center justify-between gap-4 md:h-20">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="-ml-1 p-2 lg:hidden">
          <Menu size={20} />
        </button>

        <Logo className="lg:shrink-0" />

        <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
          <Link href="/shop" className="link-underline font-mono text-[11px] uppercase tracking-wideish text-bone/85 hover:text-bone">Shop</Link>
          {nav.map((c) => (
            <div key={c.id} className="group relative">
              <Link href={`/c/${c.slug}`}
                className="link-underline inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wideish text-bone/85 hover:text-bone">
                {c.name}
                {!!c.children?.length && <ChevronDown size={11} className="opacity-50" />}
              </Link>
              {!!c.children?.length && (
                <div className="invisible absolute left-0 top-full z-50 w-56 translate-y-1 border border-bone/15 bg-ink-800 p-2 opacity-0 shadow-panel transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                  {c.children.map((s) => (
                    <Link key={s.id} href={`/c/${s.slug}`}
                      className="block px-3 py-2 font-mono text-[11px] uppercase tracking-wideish text-smoke transition-colors hover:bg-ink-700 hover:text-brass">
                      {s.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          {STATIC_LINKS.map((l) => (
            <Link key={l.href} href={l.href}
              className={cn('link-underline font-mono text-[11px] uppercase tracking-wideish',
                l.accent ? 'text-oxblood-600 text-brass' : 'text-bone/85 hover:text-bone')}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 md:gap-2">
          <Link href="/search" aria-label="Search" className="p-2 text-bone/85 hover:text-brass"><Search size={18} /></Link>
          <Link href="/wishlist" aria-label="Wishlist" className="relative hidden p-2 text-bone/85 hover:text-brass md:block">
            <Heart size={18} />
            {ids.length > 0 && <Badge n={ids.length} />}
          </Link>
          <Link href="/account" aria-label="Account" className="hidden p-2 text-bone/85 hover:text-brass md:block"><User size={18} /></Link>
          <button onClick={openCart} aria-label={`Bag, ${count} items`} className="relative p-2 text-bone/85 hover:text-brass">
            <ShoppingBag size={18} />
            {count > 0 && <Badge n={count} />}
          </button>
        </div>
      </div>

      {/* mobile category chips */}
      <div className="border-t border-bone/10 lg:hidden">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 py-2.5">
          <Chip href="/new" label="New" />
          {nav.map((c) => <Chip key={c.id} href={`/c/${c.slug}`} label={c.name} />)}
          <Chip href="/gifting" label="Gifting" />
          <Chip href="/sale" label="Sale" accent />
        </div>
      </div>

      {open && <MobileMenu categories={categories} onClose={() => setOpen(false)} />}
    </header>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center bg-brass px-1 font-mono text-[9px] font-bold text-ink">
      {n > 99 ? '99+' : n}
    </span>
  );
}

function Chip({ href, label, accent }: { href: string; label: string; accent?: boolean }) {
  return (
    <Link href={href}
      className={cn('shrink-0 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wideish',
        accent ? 'border-brass text-brass' : 'border-bone/20 text-bone/80')}>
      {label}
    </Link>
  );
}

function MobileMenu({ categories, onClose }: { categories: Category[]; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] lg:hidden">
      <div className="absolute inset-0 bg-ink/80 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm animate-slide-in flex-col border-r border-bone/15 bg-ink-800">
        <div className="flex items-center justify-between border-b border-bone/10 p-5">
          <Logo sub={false} />
          <button onClick={onClose} aria-label="Close menu" className="p-2"><X size={20} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto p-5" aria-label="Mobile">
          <Link href="/shop" className="mb-5 block font-display text-2xl uppercase tracking-tight">Shop All</Link>
          {categories.filter((c) => c.show_in_nav).map((c) => (
            <div key={c.id} className="mb-5">
              <Link href={`/c/${c.slug}`} className="block font-display text-xl uppercase tracking-tight text-bone">
                {c.name}
              </Link>
              {!!c.children?.length && (
                <div className="mt-2 flex flex-wrap gap-2 border-l border-bone/15 pl-3">
                  {c.children.map((s) => (
                    <Link key={s.id} href={`/c/${s.slug}`} className="font-mono text-[10px] uppercase tracking-wideish text-smoke">
                      {s.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div className="mt-8 space-y-3 border-t border-bone/10 pt-6">
            {['/new:New Arrivals', '/gifting:The Gift Edit', '/sale:Sale', '/wishlist:Wishlist', '/account:My Account', '/track:Track Order'].map((x) => {
              const [href, label] = x.split(':');
              return <Link key={href} href={href} className="block font-mono text-[11px] uppercase tracking-wideish text-smoke">{label}</Link>;
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
