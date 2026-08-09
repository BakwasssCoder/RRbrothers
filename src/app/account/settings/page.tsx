import { createClient } from '@/lib/supabase/server';
import { ProfileForm } from '@/components/shop/profile-form';

export default async function SettingsPage() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: profile } = await sb.from('profiles').select('*').eq('id', user!.id).single();
  return <ProfileForm profile={profile} />;
}
