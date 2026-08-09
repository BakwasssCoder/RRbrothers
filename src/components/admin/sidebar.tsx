'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard, Package, PlusCircle, FolderTree, Layers, Tag, Image as ImageIcon,
  Home, ShoppingCart, Users, Boxes, Ticket, Gift, Star, RotateCcw, FolderOpen,
  BarChart3, Settings, Menu, X, ExternalLink, LogOut,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

const GROUPS: { title: string; items: { href: string; label: string; Icon: any }[] }[] = [
  { title: 'Overview', items: [
    { href: '/admin', label: 'Dashboard', Icon: LayoutDashboard },
    { href: '/admin/analytics', label: 'Analytics', Icon: BarChart3 },
  ]},
  { title: 'Catalogue', items: [
    { href: '/admin/products', label: 'Products', Icon: Package },
    { href: '/admin/products/new', label: 'Add Product', Icon: PlusCircle },
    { href: '/admin/categories', label: 'Categories', Icon: FolderTree },
    { href: '/admin/collections', label: 'Collections', Icon: Layers },
    { href: '/admin/brands', label: 'Brands', Icon: Tag },
    { href: '/admin/gift-sets', label: 'Gift Sets', Icon: Gift },
    { href: '/admin/inventory', label: 'Inventory', Icon: Boxes },
  ]},
  { title: 'Sales', items: [
    { href: '/admin/orders', label: 'Orders', Icon: ShoppingCart },
    { href: '/admin/customers', label: 'Customers', Icon: Users },
    { href: '/admin/coupons', label: 'Coupons', Icon: Ticket },
    { href: '/admin/returns', label: 'Returns', Icon: RotateCcw },
    { href: '/admin/reviews', label: 'Reviews', Icon: Star },
  ]},
  { title: 'Content', items: [
    { href: '/admin/homepage', label: 'Homepage', Icon: Home },
    { href: '/admin/banners', label: 'Banners', Icon: ImageIcon },
    { href: '/admin/media', label: 'Media Library', Icon: FolderOpen },
    { href: '/admin/settings', label: 'Settings', Icon: Settings },
  ]},
];

export function AdminSidebar({ email, name }: { email: string; name: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className="border-b border-bone/10 p-5">
        <Link href="/admin" className="font-display text-lg tracking-[0.16em]">RR<span className="text-brass">·</span>BROTHERS</Link>
        <p className="mt-1 font-mono text-[9px] uppercase tracking-ultra text-brass">Admin Console</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {GROUPS.map((g) => (
          <div key={g.title} className="mb-5">
            <p className="px-2 pb-2 font-mono text-[9px] uppercase tracking-ultra text-smoke">{g.title}</p>
            {g.items.map(({ href, label, Icon }) => {
              const active = href === '/admin' ? path === '/admin' : path.startsWith(href);
              return (
                <Link key={href} href={href} onClick={() => setOpen(false)}
                  className={cn('flex items-center gap-2.5 px-2 py-2 font-mono text-[11px] uppercase tracking-wideish transition-colors',
                    active ? 'bg-brass text-ink' : 'text-bone/70 hover:bg-ink-700 hover:text-bone')}>
                  <Icon size={14} />{label}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      <div className="border-t border-bone/10 p-4">
        <p className="truncate font-mono text-[10px] uppercase tracking-wideish text-bone">{name}</p>
        <p className="truncate font-mono text-[9px] text-smoke">{email}</p>
        <div className="mt-3 flex gap-2">
          <Link href="/" target="_blank" className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wideish text-brass">
            <ExternalLink size={11} /> View store
          </Link>
          <button onClick={async () => { await createClient()?.auth.signOut(); window.location.href = '/admin/login'; }}
            className="ml-auto inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wideish text-smoke hover:text-oxblood-600">
            <LogOut size={11} /> Sign out
          </button>
        </div>
      </div>
    </nav>
  );

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-bone/10 bg-ink px-4 py-3 lg:hidden">
        <Link href="/admin" className="font-display text-base tracking-[0.16em]">RR<span className="text-brass">·</span>BROTHERS</Link>
        <button onClick={() => setOpen(true)} aria-label="Open admin menu"><Menu size={20} /></button>
      </header>

      <aside className="sticky top-0 hidden h-screen border-r border-bone/10 bg-ink-800 lg:block">{nav}</aside>

      {open && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <div className="absolute inset-0 bg-ink/80" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 animate-slide-in border-r border-bone/15 bg-ink-800">
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-4 p-1"><X size={18} /></button>
            {nav}
          </div>
        </div>
      )}
    </>
  );
}
