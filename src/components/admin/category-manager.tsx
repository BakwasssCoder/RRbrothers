'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Pencil, X, Settings2, ChevronRight } from 'lucide-react';
import { upsertRow, deleteRow } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';
import { Card, Field, Toggle } from '@/components/admin/ui';
import { slugify, titleCase } from '@/lib/utils';
import type { Category, CategoryAttribute } from '@/lib/types';

const KINDS = ['watch', 'perfume', 'attar', 'eyewear', 'accessory', 'generic'];
const TYPES = ['text', 'number', 'select', 'multiselect', 'boolean', 'richtext'];

/**
 * Categories drive the whole catalogue. A category's attribute schema decides
 * which fields appear on the product form, which filters appear on the listing,
 * and how the specification panel renders — so a new product family (shoes,
 * bags, jewellery) needs no code change at all.
 */
export function CategoryManager({ categories, attributes }: {
  categories: Category[]; attributes: CategoryAttribute[];
}) {
  const router = useRouter();
  const { push } = useToast();
  const [editing, setEditing] = useState<any | null>(null);
  const [attrsFor, setAttrsFor] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  const roots = categories.filter((c) => !c.parent_id);
  const childrenOf = (id: string) => categories.filter((c) => c.parent_id === id);

  async function save() {
    if (!editing.name?.trim()) { push('Name is required', 'error'); return; }
    setBusy(true);
    const res = await upsertRow('categories', {
      parent_id: editing.parent_id || null,
      name: editing.name, slug: slugify(editing.slug || editing.name),
      description: editing.description || null, tagline: editing.tagline || null,
      kind: editing.kind || 'generic',
      image_url: editing.image_url || null, banner_url: editing.banner_url || null,
      sort_order: Number(editing.sort_order) || 0,
      is_active: !!editing.is_active, show_in_nav: !!editing.show_in_nav,
      seo_title: editing.seo_title || null, seo_description: editing.seo_description || null,
    }, editing.id);
    setBusy(false);
    if (!res.ok) { push(res.error ?? 'Could not save', 'error'); return; }
    push('Category saved'); setEditing(null); router.refresh();
  }

  async function remove(id: string) {
    if (!confirm('Delete this category? Products will be left without a category.')) return;
    const res = await deleteRow('categories', id);
    if (!res.ok) { push(res.error ?? 'Could not delete', 'error'); return; }
    push('Deleted'); router.refresh();
  }

  return (
    <div className="p-5 md:p-8">
      <div className="mb-5 flex items-center justify-between">
        <p className="max-w-2xl font-mono text-[10px] uppercase tracking-wideish text-smoke">
          Add a category, then give it attributes — the storefront builds its own filters and spec panels from them.
        </p>
        <button onClick={() => setEditing({ is_active: true, show_in_nav: true, kind: 'generic', sort_order: 0 })}
          className="btn-brass btn-sm"><Plus size={13} /> New</button>
      </div>

      <div className="space-y-3">
        {roots.map((root) => (
          <Card key={root.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg uppercase tracking-tight">{root.name}</h2>
                <p className="font-mono text-[9px] uppercase tracking-wideish text-smoke">
                  /c/{root.slug} · kind: {root.kind} · {attributes.filter((a) => a.category_id === root.id).length} attributes
                  {!root.is_active && ' · hidden'}
                </p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => setAttrsFor(root)} title="Edit attributes" aria-label="Edit attributes"
                  className="p-2 text-smoke hover:text-brass"><Settings2 size={15} /></button>
                <button onClick={() => setEditing({ ...root })} aria-label="Edit category" className="p-2 text-smoke hover:text-brass"><Pencil size={15} /></button>
                <button onClick={() => remove(root.id)} aria-label="Delete category" className="p-2 text-smoke hover:text-oxblood-600"><Trash2 size={15} /></button>
                <button onClick={() => setEditing({ parent_id: root.id, kind: root.kind, is_active: true, show_in_nav: false, sort_order: 0 })}
                  className="btn-ghost btn-sm ml-2"><Plus size={11} /> Sub</button>
              </div>
            </div>

            {childrenOf(root.id).length > 0 && (
              <ul className="mt-4 space-y-1 border-l border-bone/15 pl-4">
                {childrenOf(root.id).map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-1">
                    <span className="flex items-center gap-2 font-mono text-[11px]">
                      <ChevronRight size={11} className="text-brass" />{c.name}
                      <span className="text-smoke">/c/{c.slug}</span>
                    </span>
                    <span className="flex gap-1">
                      <button onClick={() => setAttrsFor(c)} aria-label="Attributes" className="p-1.5 text-smoke hover:text-brass"><Settings2 size={13} /></button>
                      <button onClick={() => setEditing({ ...c })} aria-label="Edit" className="p-1.5 text-smoke hover:text-brass"><Pencil size={13} /></button>
                      <button onClick={() => remove(c.id)} aria-label="Delete" className="p-1.5 text-smoke hover:text-oxblood-600"><Trash2 size={13} /></button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>

      {editing && (
        <Modal title={`${editing.id ? 'Edit' : 'New'} Category`} onClose={() => setEditing(null)}
          onSave={save} busy={busy}>
          <Field label="Parent category">
            <select className="input" value={editing.parent_id ?? ''}
              onChange={(e) => setEditing({ ...editing, parent_id: e.target.value })}>
              <option value="">None (top level)</option>
              {roots.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </Field>
          <Field label="Name"><input className="input" value={editing.name ?? ''}
            onChange={(e) => setEditing({ ...editing, name: e.target.value, slug: editing.id ? editing.slug : slugify(e.target.value) })} /></Field>
          <Field label="Slug"><input className="input" value={editing.slug ?? ''}
            onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })} /></Field>
          <Field label="Kind" hint="Decides which specification panel the product page renders">
            <select className="input" value={editing.kind ?? 'generic'} onChange={(e) => setEditing({ ...editing, kind: e.target.value })}>
              {KINDS.map((k) => <option key={k} value={k}>{titleCase(k)}</option>)}
            </select>
          </Field>
          <Field label="Tagline" hint="Shown on the category hero"><input className="input" value={editing.tagline ?? ''}
            onChange={(e) => setEditing({ ...editing, tagline: e.target.value })} /></Field>
          <Field label="Banner image URL"><input className="input" value={editing.banner_url ?? ''}
            onChange={(e) => setEditing({ ...editing, banner_url: e.target.value })} /></Field>
          <Field label="Sort order"><input type="number" className="input" value={editing.sort_order ?? 0}
            onChange={(e) => setEditing({ ...editing, sort_order: e.target.value })} /></Field>
          <Toggle checked={!!editing.is_active} onChange={(v) => setEditing({ ...editing, is_active: v })} label="Active" />
          <Toggle checked={!!editing.show_in_nav} onChange={(v) => setEditing({ ...editing, show_in_nav: v })} label="Show in main navigation" />
        </Modal>
      )}

      {attrsFor && (
        <AttributeEditor category={attrsFor} initial={attributes.filter((a) => a.category_id === attrsFor.id)}
          onClose={() => setAttrsFor(null)} />
      )}
    </div>
  );
}

function AttributeEditor({ category, initial, onClose }: {
  category: Category; initial: CategoryAttribute[]; onClose: () => void;
}) {
  const [rows, setRows] = useState<any[]>(initial.map((a) => ({ ...a })));
  const [busy, setBusy] = useState(false);
  const { push } = useToast();
  const router = useRouter();

  async function save() {
    setBusy(true);
    for (const r of rows) {
      if (!r.key?.trim() || !r.label?.trim()) continue;
      await upsertRow('category_attributes', {
        category_id: category.id, key: slugify(r.key).replace(/-/g, '_'), label: r.label,
        type: r.type || 'text',
        options: typeof r.options === 'string' ? r.options.split(',').map((s: string) => s.trim()).filter(Boolean) : (r.options ?? []),
        unit: r.unit || null, group_name: r.group_name || 'Specifications',
        is_filterable: !!r.is_filterable, show_on_card: !!r.show_on_card,
        sort_order: Number(r.sort_order) || 0,
      }, r.id);
    }
    setBusy(false);
    push('Attributes saved'); onClose(); router.refresh();
  }

  async function removeAttr(r: any, i: number) {
    if (r.id) await deleteRow('category_attributes', r.id);
    setRows(rows.filter((_, j) => j !== i));
  }

  return (
    <Modal title={`${category.name} · Attributes`} onClose={onClose} onSave={save} busy={busy} wide>
      <p className="mb-4 font-mono text-[9px] uppercase tracking-wideish text-smoke">
        Each row becomes a field on the product form, a row in the spec panel, and (if filterable) a filter on the listing page.
      </p>
      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="grid gap-2 border border-bone/15 p-3 md:grid-cols-6">
            <input className="input" placeholder="key (movement)" value={r.key ?? ''}
              onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, key: e.target.value } : x))} />
            <input className="input" placeholder="Label" value={r.label ?? ''}
              onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
            <select className="input" value={r.type ?? 'text'}
              onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, type: e.target.value } : x))}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input className="input md:col-span-2" placeholder="Options, comma separated"
              value={Array.isArray(r.options) ? r.options.join(', ') : (r.options ?? '')}
              onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, options: e.target.value } : x))} />
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 font-mono text-[9px] uppercase text-smoke">
                <input type="checkbox" checked={!!r.is_filterable} className="accent-brass"
                  onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, is_filterable: e.target.checked } : x))} />
                Filter
              </label>
              <button onClick={() => removeAttr(r, i)} aria-label="Remove attribute" className="ml-auto p-1.5 text-smoke hover:text-oxblood-600"><Trash2 size={14} /></button>
            </div>
            <input className="input md:col-span-2" placeholder="Group (Case, Dial, Pyramid…)" value={r.group_name ?? ''}
              onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, group_name: e.target.value } : x))} />
          </div>
        ))}
        <button onClick={() => setRows([...rows, { type: 'select', group_name: 'Specifications', is_filterable: true, sort_order: rows.length }])}
          className="btn-ghost btn-sm"><Plus size={12} /> Add attribute</button>
      </div>
    </Modal>
  );
}

function Modal({ title, children, onClose, onSave, busy, wide }: {
  title: string; children: React.ReactNode; onClose: () => void; onSave: () => void; busy: boolean; wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/85 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative max-h-[88vh] w-full overflow-y-auto border-2 border-bone/25 bg-ink-800 ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
        <header className="sticky top-0 flex items-center justify-between border-b border-bone/15 bg-ink-800 px-5 py-3">
          <h2 className="font-display uppercase tracking-wideish">{title}</h2>
          <button onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <div className="p-5">{children}</div>
        <footer className="sticky bottom-0 flex justify-end gap-2 border-t border-bone/15 bg-ink-800 px-5 py-3">
          <button onClick={onClose} className="btn-ghost btn-sm">Cancel</button>
          <button onClick={onSave} disabled={busy} className="btn-brass btn-sm">{busy ? 'Saving…' : 'Save'}</button>
        </footer>
      </div>
    </div>
  );
}
