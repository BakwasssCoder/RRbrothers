import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { CrudManager, type FieldDef } from '@/components/admin/crud-manager';
import { GiftSetItemsEditor } from '@/components/admin/gift-set-items-editor';

export const dynamic = 'force-dynamic';

const FIELDS: FieldDef[] = [
  { key: 'name', label: 'Name', type: 'text', required: true },
  { key: 'slug', label: 'Slug', type: 'slug', required: true },
  { key: 'description', label: 'Description', type: 'textarea', hideInTable: true },
  { key: 'cover_image_url', label: 'Cover image', type: 'image' },
  { key: 'bundle_price', label: 'Bundle price', type: 'number', required: true, format: 'price' },
  { key: 'original_price', label: 'Original total', type: 'number', required: true, format: 'price' },
  { key: 'stock', label: 'Stock', type: 'number', defaultValue: 0 },
  { key: 'sort_order', label: 'Order', type: 'number', defaultValue: 0, hideInTable: true },
  { key: 'is_published', label: 'Published', type: 'boolean', defaultValue: true },
];

export default async function AdminGiftSets() {
  const { db } = await requireAdmin();
  const [{ data: sets }, { data: products }] = await Promise.all([
    db.from('gift_sets').select('*, items:gift_set_items(product_id,quantity)').order('sort_order'),
    db.from('products').select('id,name').eq('status', 'published').order('name'),
  ]);
  return (
    <>
      <AdminHeader kicker="Catalogue" title="Gift Sets" />
      <CrudManager table="gift_sets" title="Gift Set" fields={FIELDS} rows={sets ?? []} imageFolder="products"
        extraRow={(row) => <GiftSetItemsEditor giftSet={row} products={products ?? []} />} />
    </>
  );
}
