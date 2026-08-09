import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { SignOutButton } from '@/components/shop/sign-out-button';

const LINKS = [
  { href: '/account', label: 'Profile' },
  { href: '/account/orders', label: 'Orders' },
  { href: '/wishlist', label: 'Wishlist' },
  { href: '/account/addresses', label: 'Addresses' },
  { href: '/account/returns', label: 'Returns' },
  { href: '/account/settings', label: 'Settings' },
];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login?next=/account');

  return (
    <div className="container-x py-10 md:py-16">
      <span className="kicker mb-3">Your account</span>
      <h1 className="text-4xl tracking-tight md:text-5xl">{user.email}</h1>

      <div className="mt-10 grid gap-10 lg:grid-cols-[200px_1fr] lg:gap-16">
        <nav aria-label="Account" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:px-0">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}
              className="shrink-0 border border-bone/20 px-4 py-2.5 font-mono text-[10px] uppercase tracking-wideish hover:border-brass hover:text-brass lg:border-0 lg:border-l-2 lg:px-3">
              {l.label}
            </Link>
          ))}
          <SignOutButton />
        </nav>
        <div>{children}</div>
      </div>
    </div>
  );
}
