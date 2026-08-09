import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { CrudManager, type FieldDef } from '@/components/admin/crud-manager';

export const dynamic = 'force-dynamic';

const FIELDS: FieldDef[] = [
  { key: 'name', label: 'Name', type: 'text', required: true },
  { key: 'slug', label: 'Slug', type: 'slug', required: true, hint: '/collections/<slug>' },
  { key: 'description', label: 'Description', type: 'textarea', hideInTable: true },
  { key: 'banner_url', label: 'Banner image', type: 'image' },
  { key: 'mobile_banner_url', label: 'Mobile banner', type: 'image', hideInTable: true },
  { key: 'display_order', label: 'Order', type: 'number', defaultValue: 0 },
  { key: 'is_featured', label: 'Featured', type: 'boolean' },
  { key: 'is_published', label: 'Published', type: 'boolean', defaultValue: true },
  { key: 'seo_title', label: 'SEO title', type: 'text', hideInTable: true },
  { key: 'seo_description', label: 'Meta description', type: 'textarea', hideInTable: true },
];

export default async function AdminCollections() {
  const { db } = await requireAdmin();
  const { data } = await db.from('collections').select('*').order('display_order');
  return (
    <>
      <AdminHeader kicker="Content" title="Collections" />
      <CrudManager table="collections" title="Collection" fields={FIELDS} rows={data ?? []} imageFolder="collections" />
    </>
  );
}
