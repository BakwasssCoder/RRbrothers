import type { Metadata } from 'next';
import { WishlistView } from '@/components/shop/wishlist-view';

export const metadata: Metadata = { title: 'Wishlist', robots: { index: false } };

export default function WishlistPage() {
  return (
    <div className="container-x py-10 md:py-16">
      <span className="kicker mb-3">Saved for later</span>
      <h1 className="text-4xl tracking-tight md:text-6xl">Wishlist</h1>
      <WishlistView />
    </div>
  );
}
