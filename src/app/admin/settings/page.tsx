import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { SettingsForm } from '@/components/admin/settings-form';

export const dynamic = 'force-dynamic';

export default async function AdminSettings() {
  const { db } = await requireAdmin();
  const { data } = await db.from('site_settings').select('*').eq('id', true).single();
  return (
    <>
      <AdminHeader kicker="Content" title="Site Settings" />
      <SettingsForm settings={data} />
    </>
  );
}
