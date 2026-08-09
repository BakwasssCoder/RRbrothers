import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { ProductForm } from '@/components/admin/product-form';

export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  const { db } = await requireAdmin();
  const [{ data: categories }, { data: brands }] = await Promise.all([
    db.from('categories').select('id,name,slug,parent_id,kind').order('sort_order'),
    db.from('brands').select('id,name').order('name'),
  ]);
  return (
    <>
      <AdminHeader kicker="Catalogue" title="Add Product" />
      <ProductForm categories={(categories ?? []) as any} brands={brands ?? []} />
    </>
  );
}
