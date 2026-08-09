'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { saveSettings } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';
import { Card, Field, Toggle } from '@/components/admin/ui';

export function SettingsForm({ settings }: { settings: any }) {
  const [s, setS] = useState<any>(settings ?? {});
  const [busy, setBusy] = useState(false);
  const { push } = useToast();
  const router = useRouter();
  const set = (k: string, v: any) => setS((p: any) => ({ ...p, [k]: v }));

  async function save() {
    setBusy(true);
    const { id, updated_at, ...values } = s;
    ['shipping_fee', 'free_shipping_threshold', 'express_shipping_fee', 'cod_fee', 'cod_max_order_value', 'return_window_days']
      .forEach((k) => { if (values[k] !== null && values[k] !== '') values[k] = Number(values[k]); });
    const res = await saveSettings(values);
    setBusy(false);
    if (!res.ok) { push(res.error ?? 'Could not save', 'error'); return; }
    push('Settings saved'); router.refresh();
  }

  const text = (k: string, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input className="input" value={s[k] ?? ''} onChange={(e) => set(k, e.target.value)} />
    </Field>
  );
  const num = (k: string, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input type="number" className="input" value={s[k] ?? ''} onChange={(e) => set(k, e.target.value)} />
    </Field>
  );
  const area = (k: string, label: string) => (
    <Field label={label}>
      <textarea rows={5} className="input resize-none" value={s[k] ?? ''} onChange={(e) => set(k, e.target.value)} />
    </Field>
  );

  return (
    <div className="p-5 md:p-8">
      <div className="mb-5 flex justify-end">
        <button onClick={save} disabled={busy} className="btn-brass btn-sm"><Save size={13} />{busy ? 'Saving…' : 'Save Settings'}</button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Brand</h2>
          {text('brand_name', 'Brand name')}
          {text('tagline', 'Tagline')}
          {text('logo_url', 'Logo URL')}
          {text('favicon_url', 'Favicon URL')}
          {text('accent_color', 'Accent colour', 'Hex, e.g. #C9A227')}
        </Card>

        <Card>
          <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Contact & social</h2>
          {text('email', 'Email')}
          {text('phone', 'Phone')}
          {text('whatsapp', 'WhatsApp number')}
          {text('instagram', 'Instagram URL')}
          {text('facebook', 'Facebook URL')}
          {text('youtube', 'YouTube URL')}
          {text('address', 'Address')}
        </Card>

        <Card>
          <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Announcement bar</h2>
          <Toggle checked={!!s.announcement_enabled} onChange={(v) => set('announcement_enabled', v)} label="Show announcement bar" />
          {text('announcement_text', 'Announcement text')}
          {text('announcement_url', 'Announcement link')}
        </Card>

        <Card>
          <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Shipping & payments</h2>
          {num('shipping_fee', 'Standard shipping fee')}
          {num('free_shipping_threshold', 'Free shipping above')}
          {num('express_shipping_fee', 'Express shipping fee')}
          <Toggle checked={!!s.cod_enabled} onChange={(v) => set('cod_enabled', v)} label="Cash on delivery enabled" />
          {num('cod_fee', 'COD handling fee')}
          {num('cod_max_order_value', 'COD maximum order value')}
          {num('return_window_days', 'Return window (days)')}
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Policy pages</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {area('shipping_policy', 'Shipping policy')}
            {area('return_policy', 'Return policy')}
            {area('warranty_policy', 'Warranty')}
            {area('privacy_policy', 'Privacy policy')}
            {area('terms', 'Terms of service')}
          </div>
        </Card>
      </div>
    </div>
  );
}
