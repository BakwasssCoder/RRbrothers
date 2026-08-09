import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { CrudManager, type FieldDef } from '@/components/admin/crud-manager';

export const dynamic = 'force-dynamic';

const FIELDS: FieldDef[] = [
  { key: 'name', label: 'Name', type: 'text', required: true },
  { key: 'slug', label: 'Slug', type: 'slug', required: true },
  { key: 'logo_url', label: 'Logo', type: 'image' },
  { key: 'description', label: 'Description', type: 'textarea', hideInTable: true },
  { key: 'is_active', label: 'Active', type: 'boolean', defaultValue: true },
];

export default async function AdminBrands() {
  const { db } = await requireAdmin();
  const { data } = await db.from('brands').select('*').order('name');
  return (
    <>
      <AdminHeader kicker="Catalogue" title="Brands" />
      <CrudManager table="brands" title="Brand" fields={FIELDS} rows={data ?? []} imageFolder="brand" />
    </>
  );
}
