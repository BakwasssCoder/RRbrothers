import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

/** Throws the caller back to the login screen unless they are staff/admin. */
export async function requireAdmin() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/admin/login');

  const { data: profile } = await sb.from('profiles').select('id,role,full_name,email').eq('id', user.id).single();
  if (!profile || !['admin', 'staff'].includes(profile.role)) redirect('/admin/login?error=forbidden');

  return { user, profile, db: createAdminClient() };
}

/** For server actions — returns null instead of redirecting. */
export async function getAdmin() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data: profile } = await sb.from('profiles').select('id,role').eq('id', user.id).single();
  if (!profile || !['admin', 'staff'].includes(profile.role)) return null;
  return { user, profile, db: createAdminClient() };
}
