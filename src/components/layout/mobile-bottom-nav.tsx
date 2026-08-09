'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, Search, Heart, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/providers/cart-provider';
import { useWishlist } from '@/components/providers/wishlist-provider';
import { cn } from '@/lib/utils';

export function MobileBottomNav() {
  const path = usePathname();
  const { count, openCart } = useCart();
  const { ids } = useWishlist();
  if (path.startsWith('/admin')) return null;

  const items = [
    { href: '/', label: 'Home', Icon: Home },
    { href: '/shop', label: 'Explore', Icon: LayoutGrid },
    { href: '/search', label: 'Search', Icon: Search },
    { href: '/wishlist', label: 'Saved', Icon: Heart, badge: ids.length },
  ];

  return (
    <nav aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-bone/15 bg-ink/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="grid grid-cols-5">
        {items.map(({ href, label, Icon, badge }) => {
          const active = href === '/' ? path === '/' : path.startsWith(href);
          return (
            <Link key={href} href={href}
              className={cn('relative flex flex-col items-center gap-1 py-2.5', active ? 'text-brass' : 'text-smoke')}>
              <Icon size={18} />
              {!!badge && <span className="absolute right-[22%] top-1.5 h-1.5 w-1.5 rounded-full bg-brass" />}
              <span className="font-mono text-[9px] uppercase tracking-wideish">{label}</span>
            </Link>
          );
        })}
        <button onClick={openCart} className="relative flex flex-col items-center gap-1 py-2.5 text-smoke">
          <ShoppingBag size={18} />
          {count > 0 && (
            <span className="absolute right-[22%] top-1 flex h-4 min-w-4 items-center justify-center bg-brass px-1 font-mono text-[9px] font-bold text-ink">{count}</span>
          )}
          <span className="font-mono text-[9px] uppercase tracking-wideish">Bag</span>
        </button>
      </div>
    </nav>
  );
}
