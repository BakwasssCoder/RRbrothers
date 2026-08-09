import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { CrudManager, type FieldDef } from '@/components/admin/crud-manager';

export const dynamic = 'force-dynamic';

const FIELDS: FieldDef[] = [
  { key: 'code', label: 'Code', type: 'text', required: true, hint: 'Shown to customers. Case-insensitive.' },
  { key: 'description', label: 'Description', type: 'text' },
  { key: 'discount_type', label: 'Type', type: 'select', defaultValue: 'percentage',
    options: [{ value: 'percentage', label: 'Percentage' }, { value: 'fixed', label: 'Fixed amount' }] },
  { key: 'discount_value', label: 'Value', type: 'number', required: true },
  { key: 'min_order_value', label: 'Minimum order', type: 'number', defaultValue: 0 },
  { key: 'max_discount', label: 'Max discount', type: 'number', hideInTable: true, hint: 'Caps percentage coupons' },
  { key: 'usage_limit', label: 'Total usage limit', type: 'number', hideInTable: true },
  { key: 'per_user_limit', label: 'Per-customer limit', type: 'number', defaultValue: 1, hideInTable: true },
  { key: 'starts_at', label: 'Starts at', type: 'date', hideInTable: true },
  { key: 'expires_at', label: 'Expires at', type: 'date', hideInTable: true },
  { key: 'is_active', label: 'Active', type: 'boolean', defaultValue: true },
];

export default async function AdminCoupons() {
  const { db } = await requireAdmin();
  const { data } = await db.from('coupons').select('*').order('created_at', { ascending: false });
  return (
    <>
      <AdminHeader kicker="Sales" title="Coupons" />
      <CrudManager table="coupons" title="Coupon" fields={FIELDS} rows={data ?? []} />
    </>
  );
}
