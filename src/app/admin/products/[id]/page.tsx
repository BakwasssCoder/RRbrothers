import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { ProductForm } from '@/components/admin/product-form';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  const { db } = await requireAdmin();
  const [{ data: product }, { data: categories }, { data: brands }] = await Promise.all([
    db.from('products').select('*, images:product_images(*), variants:product_variants(*), inventory(*)').eq('id', params.id).maybeSingle(),
    db.from('categories').select('id,name,slug,parent_id,kind').order('sort_order'),
    db.from('brands').select('id,name').order('name'),
  ]);
  if (!product) notFound();

  return (
    <>
      <AdminHeader kicker="Catalogue" title={product.name} />
      <ProductForm product={product as any} categories={(categories ?? []) as any} brands={brands ?? []} />
    </>
  );
}
