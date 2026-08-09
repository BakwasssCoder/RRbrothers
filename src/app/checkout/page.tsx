import type { Metadata } from 'next';
import { getSettings } from '@/lib/queries';
import { createClient } from '@/lib/supabase/server';
import { CheckoutFlow } from '@/components/shop/checkout-flow';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: { coupon?: string } }) {
  const settings = await getSettings();
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();

  let profile = null;
  let addresses: any[] = [];
  if (user) {
    const [{ data: p }, { data: a }] = await Promise.all([
      sb.from('profiles').select('full_name,email,phone').eq('id', user.id).single(),
      sb.from('addresses').select('*').eq('user_id', user.id).order('is_default', { ascending: false }),
    ]);
    profile = p; addresses = a ?? [];
  }

  return <CheckoutFlow settings={settings} profile={profile} addresses={addresses}
    initialCoupon={searchParams.coupon ?? null} isLoggedIn={!!user} />;
}
