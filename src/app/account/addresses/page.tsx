import { createClient } from '@/lib/supabase/server';
import { AddressManager } from '@/components/shop/address-manager';

export default async function AddressesPage() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data } = await sb.from('addresses').select('*').eq('user_id', user!.id)
    .order('is_default', { ascending: false });
  return <AddressManager initial={data ?? []} userId={user!.id} />;
}
