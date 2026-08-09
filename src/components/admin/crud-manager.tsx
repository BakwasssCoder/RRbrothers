'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Plus, Trash2, Pencil, X } from 'lucide-react';
import { upsertRow, deleteRow } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';
import { Card, Field, Toggle, Table } from '@/components/admin/ui';
import { MediaPicker } from '@/components/admin/media-picker';
import { slugify, formatPrice, formatDate } from '@/lib/utils';

export type FieldType = 'text' | 'textarea' | 'number' | 'boolean' | 'select' | 'image' | 'date' | 'slug' | 'tags';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  hint?: string;
  required?: boolean;
  defaultValue?: any;
  hideInTable?: boolean;
  format?: 'price' | 'date';
}

/**
 * Generic admin CRUD surface. Used for collections, brands, banners, coupons
 * and gift sets so every entity behaves the same way.
 */
export function CrudManager({ table, fields, rows, title, imageFolder = 'banners', extraRow }: {
  table: string;
  fields: FieldDef[];
  rows: any[];
  title: string;
  imageFolder?: string;
  extraRow?: (row: any) => React.ReactNode;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [editing, setEditing] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const [pickerKey, setPickerKey] = useState<string | null>(null);

  const blank = () => Object.fromEntries(fields.map((f) => [f.key, f.defaultValue ?? (f.type === 'boolean' ? false : f.type === 'number' ? 0 : '')]));
  const tableFields = fields.filter((f) => !f.hideInTable).slice(0, 5);

  async function save() {
    if (!editing) return;
    for (const f of fields) {
      if (f.required && !String(editing[f.key] ?? '').trim()) { push(`${f.label} is required`, 'error'); return; }
    }
    setBusy(true);
    const payload: Record<string, any> = {};
    for (const f of fields) {
      let v = editing[f.key];
      if (f.type === 'number') v = v === '' || v == null ? null : Number(v);
      if (f.type === 'slug') v = slugify(String(v ?? ''));
      if (f.type === 'tags') v = Array.isArray(v) ? v : String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
      if (f.type === 'date') v = v || null;
      if (v === '') v = null;
      payload[f.key] = v;
    }
    const res = await upsertRow(table, payload, editing.id);
    setBusy(false);
    if (!res.ok) { push(res.error ?? 'Could not save', 'error'); return; }
    push('Saved'); setEditing(null); router.refresh();
  }

  async function remove(id: string) {
    if (!confirm('Delete this permanently?')) return;
    const res = await deleteRow(table, id);
    if (!res.ok) { push(res.error ?? 'Could not delete', 'error'); return; }
    push('Deleted'); router.refresh();
  }

  return (
    <div className="p-5 md:p-8">
      <div className="mb-5 flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{rows.length} {title.toLowerCase()}</p>
        <button onClick={() => setEditing(blank())} className="btn-brass btn-sm"><Plus size={13} /> New</button>
      </div>

      <Table head={[...tableFields.map((f) => f.label), '']}>
        {rows.map((r) => (
          <tr key={r.id} className="hover:bg-ink-800">
            {tableFields.map((f) => (
              <td key={f.key} className="px-4 py-3 font-mono text-[11px]">
                {f.type === 'image' ? (
                  r[f.key] ? <span className="relative block h-10 w-14 overflow-hidden border border-bone/15">
                    <Image src={r[f.key]} alt="" fill sizes="56px" className="object-cover" /></span> : '—'
                ) : f.type === 'boolean' ? (
                  <span className={r[f.key] ? 'text-brass' : 'text-smoke'}>{r[f.key] ? 'Yes' : 'No'}</span>
                ) : f.format === 'price' ? formatPrice(r[f.key])
                  : f.format === 'date' ? formatDate(r[f.key])
                  : Array.isArray(r[f.key]) ? r[f.key].join(', ')
                  : String(r[f.key] ?? '—')}
              </td>
            ))}
            <td className="px-4 py-3 text-right">
              <div className="flex items-center justify-end gap-1">
                {extraRow?.(r)}
                <button onClick={() => setEditing({ ...r })} aria-label="Edit" className="p-2 text-smoke hover:text-brass"><Pencil size={14} /></button>
                <button onClick={() => remove(r.id)} aria-label="Delete" className="p-2 text-smoke hover:text-oxblood-600"><Trash2 size={14} /></button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
      {!rows.length && <p className="mt-6 text-sm text-smoke">Nothing here yet.</p>}

      {editing && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-ink/85 backdrop-blur-sm" onClick={() => setEditing(null)} />
          <div className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto border-2 border-bone/25 bg-ink-800">
            <header className="sticky top-0 flex items-center justify-between border-b border-bone/15 bg-ink-800 px-5 py-3">
              <h2 className="font-display uppercase tracking-wideish">{editing.id ? 'Edit' : 'New'} {title}</h2>
              <button onClick={() => setEditing(null)} aria-label="Close"><X size={18} /></button>
            </header>
            <div className="p-5">
              {fields.map((f) => (
                <Field key={f.key} label={f.label} hint={f.hint}>
                  {f.type === 'textarea' ? (
                    <textarea rows={3} className="input resize-none" value={editing[f.key] ?? ''}
                      onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} />
                  ) : f.type === 'boolean' ? (
                    <Toggle checked={!!editing[f.key]} onChange={(v) => setEditing({ ...editing, [f.key]: v })} label={f.label} />
                  ) : f.type === 'select' ? (
                    <select className="input" value={editing[f.key] ?? ''}
                      onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })}>
                      <option value="">—</option>
                      {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : f.type === 'image' ? (
                    <div className="flex gap-2">
                      <input className="input" value={editing[f.key] ?? ''}
                        onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} />
                      <button onClick={() => setPickerKey(f.key)} className="btn-ghost btn-sm shrink-0">Pick</button>
                    </div>
                  ) : f.type === 'tags' ? (
                    <input className="input" value={Array.isArray(editing[f.key]) ? editing[f.key].join(', ') : (editing[f.key] ?? '')}
                      onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} />
                  ) : (
                    <input type={f.type === 'number' ? 'number' : f.type === 'date' ? 'datetime-local' : 'text'}
                      className="input" value={f.type === 'date' && editing[f.key] ? String(editing[f.key]).slice(0, 16) : (editing[f.key] ?? '')}
                      onChange={(e) => setEditing({ ...editing, [f.key]: f.type === 'slug' ? slugify(e.target.value) : e.target.value })} />
                  )}
                </Field>
              ))}
            </div>
            <footer className="sticky bottom-0 flex justify-end gap-2 border-t border-bone/15 bg-ink-800 px-5 py-3">
              <button onClick={() => setEditing(null)} className="btn-ghost btn-sm">Cancel</button>
              <button onClick={save} disabled={busy} className="btn-brass btn-sm">{busy ? 'Saving…' : 'Save'}</button>
            </footer>
          </div>
        </div>
      )}

      {pickerKey && (
        <MediaPicker folder={imageFolder} multiple={false}
          onClose={() => setPickerKey(null)}
          onPick={(urls) => { setEditing({ ...editing, [pickerKey]: urls[0] }); setPickerKey(null); }} />
      )}
    </div>
  );
}
