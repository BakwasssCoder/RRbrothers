import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { HomepageEditor } from '@/components/admin/homepage-editor';

export const dynamic = 'force-dynamic';

export default async function AdminHomepage() {
  const { db } = await requireAdmin();
  const { data } = await db.from('homepage_sections').select('*').order('sort_order');
  return (
    <>
      <AdminHeader kicker="Content" title="Homepage Builder" />
      <HomepageEditor sections={data ?? []} />
    </>
  );
}
