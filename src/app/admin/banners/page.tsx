import { requireAdmin } from '@/lib/admin/guard';
import { AdminHeader } from '@/components/admin/ui';
import { CrudManager, type FieldDef } from '@/components/admin/crud-manager';

export const dynamic = 'force-dynamic';

const FIELDS: FieldDef[] = [
  { key: 'title', label: 'Internal title', type: 'text', required: true },
  { key: 'position', label: 'Position', type: 'select', defaultValue: 'hero',
    options: ['hero', 'category', 'campaign', 'sale', 'collection', 'strip'].map((v) => ({ value: v, label: v })) },
  { key: 'kicker', label: 'Kicker', type: 'text', hint: 'e.g. ISSUE #001' },
  { key: 'headline', label: 'Headline', type: 'text' },
  { key: 'subheadline', label: 'Subheadline', type: 'text', hideInTable: true },
  { key: 'desktop_image_url', label: 'Desktop image', type: 'image', hideInTable: true },
  { key: 'mobile_image_url', label: 'Mobile image', type: 'image', hideInTable: true },
  { key: 'video_url', label: 'Video URL', type: 'text', hideInTable: true },
  { key: 'cta_label', label: 'CTA label', type: 'text', hideInTable: true },
  { key: 'cta_url', label: 'CTA link', type: 'text', hideInTable: true },
  { key: 'cta2_label', label: 'Secondary CTA label', type: 'text', hideInTable: true },
  { key: 'cta2_url', label: 'Secondary CTA link', type: 'text', hideInTable: true },
  { key: 'starts_at', label: 'Starts at', type: 'date', hideInTable: true },
  { key: 'ends_at', label: 'Ends at', type: 'date', hideInTable: true },
  { key: 'priority', label: 'Priority', type: 'number', defaultValue: 0, hint: 'Highest priority active hero wins' },
  { key: 'is_active', label: 'Active', type: 'boolean', defaultValue: true },
];

export default async function AdminBanners() {
  const { db } = await requireAdmin();
  const { data } = await db.from('banners').select('*').order('position').order('priority', { ascending: false });
  return (
    <>
      <AdminHeader kicker="Content" title="Banners & Campaigns" />
      <CrudManager table="banners" title="Banner" fields={FIELDS} rows={data ?? []} imageFolder="banners" />
    </>
  );
}
