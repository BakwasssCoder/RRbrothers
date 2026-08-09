import type { Metadata, Viewport } from 'next';
import { Oswald, Playfair_Display, Inter } from 'next/font/google';
import './globals.css';
import { getNavCategories, getSettings } from '@/lib/queries';
import { CartProvider } from '@/components/providers/cart-provider';
import { WishlistProvider } from '@/components/providers/wishlist-provider';
import { ToastProvider } from '@/components/ui/toast';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { CartDrawer } from '@/components/layout/cart-drawer';
import { AnnouncementBar } from '@/components/layout/announcement-bar';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';

const display = Oswald({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-display', display: 'swap' });
const serif = Playfair_Display({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-serif', display: 'swap' });
const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

// Every page reads the Supabase session cookie and live stock levels, so the
// whole app renders per request. This also keeps the build free of any
// database dependency.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(SITE),
    title: { default: `${s.brand_name} — ${s.tagline}`, template: `%s · ${s.brand_name}` },
    description:
      'RR BROTHERS — the house of time and fragrance. Watches, perfumes, attar, eyewear and accessories, built for people who choose rather than buy.',
    keywords: ['watches', 'perfume', 'attar', 'sunglasses', 'wallets', 'belts', 'gift sets', 'RR Brothers'],
    openGraph: {
      type: 'website', siteName: s.brand_name, locale: 'en_IN', url: SITE,
      title: `${s.brand_name} — ${s.tagline}`,
      description: 'Watches × Fragrance × Attar × Eyewear × Accessories.',
    },
    twitter: { card: 'summary_large_image', title: `${s.brand_name} — ${s.tagline}` },
    robots: { index: true, follow: true },
    alternates: { canonical: SITE },
  };
}

export const viewport: Viewport = {
  themeColor: '#0B0B0C',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, categories] = await Promise.all([getSettings(), getNavCategories()]);

  return (
    <html lang="en" className={`${display.variable} ${serif.variable} ${sans.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[999] focus:bg-brass focus:px-4 focus:py-2 focus:text-ink">
          Skip to content
        </a>
        <ToastProvider>
          <CartProvider>
            <WishlistProvider>
              <AnnouncementBar settings={settings} />
              <Header categories={categories} />
              <main id="main">{children}</main>
              <Footer settings={settings} categories={categories} />
              <CartDrawer settings={settings} />
              <MobileBottomNav />
            </WishlistProvider>
          </CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
