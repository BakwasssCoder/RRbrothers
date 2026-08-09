import type { Metadata } from 'next';
import { getSettings } from '@/lib/queries';
import { CartView } from '@/components/shop/cart-view';

export const metadata: Metadata = { title: 'Your Bag', robots: { index: false } };

export default async function CartPage() {
  const settings = await getSettings();
  return (
    <div className="container-x py-10 md:py-16">
      <h1 className="text-4xl tracking-tight md:text-6xl">Your RR Bag</h1>
      <CartView settings={settings} />
    </div>
  );
}
