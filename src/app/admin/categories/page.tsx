import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { CategoryManager } from '@/components/admin/category-manager';

export const dynamic = 'force-dynamic';

export default async function AdminCategories() {
  const { db } = await requireAdmin();
  const [{ data: categories }, { data: attrs }] = await Promise.all([
    db.from('categories').select('*').order('sort_order'),
    db.from('category_attributes').select('*').order('sort_order'),
  ]);
  return (
    <>
      <AdminHeader kicker="Catalogue" title="Categories & Attributes" />
      <CategoryManager categories={categories ?? []} attributes={attrs ?? []} />
    </>
  );
}
