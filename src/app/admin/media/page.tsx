import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { MediaLibrary } from '@/components/admin/media-library';

export const dynamic = 'force-dynamic';

export default async function AdminMedia() {
  const { db } = await requireAdmin();
  const { data } = await db.from('media').select('*').order('created_at', { ascending: false }).limit(300);
  return (
    <>
      <AdminHeader kicker="Content" title="Media Library" />
      <MediaLibrary initial={data ?? []} />
    </>
  );
}
