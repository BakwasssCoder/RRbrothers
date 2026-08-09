'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Plus, Trash2, GripVertical, Star, Save, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { saveProduct } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';
import { Card, Field, Toggle } from '@/components/admin/ui';
import { MediaPicker } from '@/components/admin/media-picker';
import { slugify, discountPercent, formatPrice } from '@/lib/utils';
import type { CategoryAttribute, Product } from '@/lib/types';

interface Cat { id: string; name: string; slug: string; parent_id: string | null; kind: string }

const BLANK = {
  name: '', slug: '', sku: '', category_id: '', brand_id: '',
  short_description: '', description: '', story: '',
  mrp: 0, price: 0, sale_price: null as number | null,
  tags: [] as string[], status: 'draft',
  is_featured: false, is_new_arrival: false, is_best_seller: false, is_limited: false,
  track_inventory: true, low_stock_threshold: 3,
  warranty: '', included_items: [] as string[],
  seo_title: '', seo_description: '', og_image_url: '',
  attributes: {} as Record<string, any>,
};

export function ProductForm({ product, categories, brands }: {
  product?: Product & { images?: any[]; variants?: any[]; inventory?: any[] };
  categories: Cat[];
  brands: { id: string; name: string }[];
}) {
  const router = useRouter();
  const { push } = useToast();

  const [form, setForm] = useState<any>(() => product ? {
    ...BLANK, ...product,
    brand_id: product.brand_id ?? '', category_id: product.category_id ?? '',
    short_description: product.short_description ?? '', description: product.description ?? '',
    story: product.story ?? '', warranty: product.warranty ?? '',
    seo_title: product.seo_title ?? '', seo_description: product.seo_description ?? '',
    og_image_url: product.og_image_url ?? '', sku: product.sku ?? '',
    included_items: product.included_items ?? [], attributes: product.attributes ?? {},
  } : { ...BLANK });

  const [images, setImages] = useState<{ url: string; alt: string; sort_order: number; is_primary: boolean }[]>(
    () => (product?.images ?? []).map((i: any, idx: number) => ({
      url: i.url, alt: i.alt ?? '', sort_order: i.sort_order ?? idx, is_primary: i.is_primary,
    })).sort((a: any, b: any) => a.sort_order - b.sort_order)
  );

  const [variants, setVariants] = useState<any[]>(() =>
    (product?.variants ?? []).map((v: any) => ({
      ...v,
      stock: (product?.inventory ?? []).find((r: any) => r.variant_id === v.id)?.stock ?? 0,
    })).sort((a: any, b: any) => a.sort_order - b.sort_order)
  );

  const [simpleStock, setSimpleStock] = useState<number>(
    () => (product?.inventory ?? []).find((r: any) => r.variant_id === null)?.stock ?? 0
  );

  const [attrDefs, setAttrDefs] = useState<CategoryAttribute[]>([]);
  const [busy, setBusy] = useState(false);
  const [pickerFor, setPickerFor] = useState<null | 'gallery' | 'og'>(null);

  // Attribute schema follows whichever category is selected — this is what makes
  // adding a brand-new category a zero-code operation.
  useEffect(() => {
    if (!form.category_id) { setAttrDefs([]); return; }
    const cat = categories.find((c) => c.id === form.category_id);
    const ids = [form.category_id, cat?.parent_id].filter(Boolean) as string[];
    const sb = createClient();
    if (!sb) return;
    sb.from('category_attributes').select('*').in('category_id', ids).order('sort_order')
      .then(({ data }) => setAttrDefs((data ?? []) as CategoryAttribute[]));
  }, [form.category_id, categories]);

  const grouped = useMemo(() => {
    const g = new Map<string, CategoryAttribute[]>();
    for (const a of attrDefs) g.set(a.group_name, [...(g.get(a.group_name) ?? []), a]);
    return Array.from(g.entries());
  }, [attrDefs]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const setAttr = (k: string, v: any) => setForm((f: any) => ({ ...f, attributes: { ...f.attributes, [k]: v } }));

  const off = discountPercent(Number(form.mrp), Number(form.sale_price || form.price));

  async function submit(status?: string) {
    if (!form.name?.trim()) { push('Product name is required', 'error'); return; }
    if (!form.category_id) { push('Pick a category', 'error'); return; }
    if (Number(form.price) <= 0) { push('Selling price must be greater than 0', 'error'); return; }
    if (Number(form.mrp) < Number(form.price)) { push('MRP cannot be lower than the selling price', 'error'); return; }

    setBusy(true);
    const payload = {
      ...form,
      slug: form.slug || slugify(form.name),
      sku: form.sku || null,
      brand_id: form.brand_id || null,
      sale_price: form.sale_price ? Number(form.sale_price) : null,
      mrp: Number(form.mrp), price: Number(form.price),
      low_stock_threshold: Number(form.low_stock_threshold) || 3,
      status: status ?? form.status,
    };
    delete payload.images; delete payload.variants; delete payload.inventory;
    delete payload.category; delete payload.rating_avg; delete payload.rating_count;
    delete payload.units_sold; delete payload.view_count; delete payload.created_at;
    delete payload.updated_at; delete payload.search_tsv; delete payload.id;

    const res = await saveProduct({
      id: product?.id, product: payload,
      images: images.map((im, i) => ({ ...im, sort_order: i, is_primary: i === 0 || im.is_primary })),
      variants: variants.map((v, i) => ({ ...v, sort_order: i })),
      stock: variants.length ? undefined : simpleStock,
    });
    setBusy(false);

    if (!res.ok) { push(res.error ?? 'Could not save', 'error'); return; }
    push(product ? 'Product updated' : 'Product created');
    if (!product) router.push(`/admin/products/${res.id}`);
    else router.refresh();
  }

  return (
    <div className="p-5 md:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/products" className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wideish text-smoke hover:text-brass">
          <ArrowLeft size={13} /> Back to products
        </Link>
        <div className="flex gap-2">
          <button onClick={() => submit('draft')} disabled={busy} className="btn-ghost btn-sm">Save Draft</button>
          <button onClick={() => submit('published')} disabled={busy} className="btn-brass btn-sm">
            <Save size={13} />{busy ? 'Saving…' : 'Save & Publish'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Basics</h2>
            <Field label="Product name">
              <input className="input" value={form.name}
                onChange={(e) => { set('name', e.target.value); if (!product) set('slug', slugify(e.target.value)); }} />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Slug" hint="Used in the URL: /product/<slug>">
                <input className="input" value={form.slug} onChange={(e) => set('slug', slugify(e.target.value))} />
              </Field>
              <Field label="SKU">
                <input className="input" value={form.sku ?? ''} onChange={(e) => set('sku', e.target.value)} />
              </Field>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Category">
                <select className="input" value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
                  <option value="">Select a category</option>
                  {categories.filter((c) => !c.parent_id).map((root) => (
                    <optgroup key={root.id} label={root.name}>
                      <option value={root.id}>{root.name} (all)</option>
                      {categories.filter((c) => c.parent_id === root.id).map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </Field>
              <Field label="Brand (optional)">
                <select className="input" value={form.brand_id ?? ''} onChange={(e) => set('brand_id', e.target.value)}>
                  <option value="">None</option>
                  {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Short description" hint="One line shown under the product name">
              <input className="input" value={form.short_description ?? ''} onChange={(e) => set('short_description', e.target.value)} />
            </Field>
            <Field label="The Story" hint="Editorial line shown above the specs. Keep it short and confident.">
              <textarea rows={2} className="input resize-none" value={form.story ?? ''} onChange={(e) => set('story', e.target.value)} />
            </Field>
            <Field label="Full description">
              <textarea rows={6} className="input resize-none" value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} />
            </Field>
          </Card>

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-mono text-[10px] uppercase tracking-ultra text-brass">Images</h2>
              <button onClick={() => setPickerFor('gallery')} className="btn-ghost btn-sm"><Plus size={12} /> Add images</button>
            </div>
            {!images.length ? (
              <p className="text-sm text-smoke">No images yet. The first image becomes the primary.</p>
            ) : (
              <div className="grid grid-cols-3 gap-3 md:grid-cols-5">
                {images.map((im, i) => (
                  <div key={im.url + i} className="group relative aspect-square border border-bone/15 bg-ink">
                    <Image src={im.url} alt="" fill sizes="120px" className="object-cover" />
                    {i === 0 && <span className="absolute left-1 top-1 bg-brass px-1.5 py-0.5 font-mono text-[8px] uppercase text-ink">Primary</span>}
                    <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink/85 opacity-0 transition-opacity group-hover:opacity-100">
                      <button aria-label="Make primary" className="p-1.5 hover:text-brass"
                        onClick={() => setImages((prev) => [prev[i], ...prev.filter((_, j) => j !== i)])}>
                        <Star size={12} />
                      </button>
                      <button aria-label="Move left" className="p-1.5 hover:text-brass" disabled={i === 0}
                        onClick={() => setImages((prev) => { const n = [...prev]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })}>
                        <GripVertical size={12} />
                      </button>
                      <button aria-label="Remove image" className="p-1.5 hover:text-oxblood-600"
                        onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {grouped.length > 0 && (
            <Card>
              <h2 className="mb-1 font-mono text-[10px] uppercase tracking-ultra text-brass">Specifications</h2>
              <p className="mb-4 font-mono text-[9px] uppercase tracking-wideish text-smoke">
                These fields come from the category's attribute schema. Edit them under Categories.
              </p>
              {grouped.map(([group, attrs]) => (
                <div key={group} className="mb-5">
                  <p className="mb-2 font-mono text-[9px] uppercase tracking-ultra text-smoke">{group}</p>
                  <div className="grid gap-4 md:grid-cols-2">
                    {attrs.map((a) => (
                      <Field key={a.id} label={a.label + (a.unit ? ` (${a.unit})` : '')}>
                        {a.type === 'select' ? (
                          <select className="input" value={form.attributes[a.key] ?? ''} onChange={(e) => setAttr(a.key, e.target.value)}>
                            <option value="">—</option>
                            {a.options.map((o) => <option key={o} value={o}>{o}</option>)}
                          </select>
                        ) : a.type === 'multiselect' ? (
                          <div className="flex flex-wrap gap-1.5 border border-bone/20 bg-ink-800 p-2">
                            {a.options.map((o) => {
                              const cur: string[] = Array.isArray(form.attributes[a.key]) ? form.attributes[a.key] : [];
                              const on = cur.includes(o);
                              return (
                                <button key={o} type="button"
                                  onClick={() => setAttr(a.key, on ? cur.filter((x) => x !== o) : [...cur, o])}
                                  className={`border px-2 py-1 font-mono text-[9px] uppercase tracking-wideish ${
                                    on ? 'border-brass bg-brass text-ink' : 'border-bone/25 text-bone/70'}`}>
                                  {o}
                                </button>
                              );
                            })}
                          </div>
                        ) : a.type === 'boolean' ? (
                          <Toggle checked={!!form.attributes[a.key]} onChange={(v) => setAttr(a.key, v)} label={a.label} />
                        ) : a.type === 'number' ? (
                          <input type="number" className="input" value={form.attributes[a.key] ?? ''} onChange={(e) => setAttr(a.key, e.target.value)} />
                        ) : (
                          <input className="input" value={form.attributes[a.key] ?? ''} onChange={(e) => setAttr(a.key, e.target.value)} />
                        )}
                      </Field>
                    ))}
                  </div>
                </div>
              ))}
            </Card>
          )}

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-mono text-[10px] uppercase tracking-ultra text-brass">Variants</h2>
              <button className="btn-ghost btn-sm"
                onClick={() => setVariants([...variants, {
                  name: '', option_type: 'size', option_value: '', sku: '',
                  price: null, mrp: null, sale_price: null, sort_order: variants.length, is_active: true, stock: 0,
                }])}>
                <Plus size={12} /> Add variant
              </button>
            </div>
            {!variants.length ? (
              <div>
                <p className="mb-4 text-sm text-smoke">No variants — this product is sold as a single SKU.</p>
                <Field label="Stock on hand">
                  <input type="number" className="input max-w-[160px]" value={simpleStock}
                    onChange={(e) => setSimpleStock(Number(e.target.value))} />
                </Field>
              </div>
            ) : (
              <div className="space-y-3">
                {variants.map((v, i) => (
                  <div key={i} className="grid gap-2 border border-bone/15 p-3 md:grid-cols-6">
                    <input className="input" placeholder="Name (50ml)" value={v.name}
                      onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, name: e.target.value, option_value: e.target.value } : x))} />
                    <select className="input" value={v.option_type}
                      onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, option_type: e.target.value } : x))}>
                      {['size', 'color', 'volume', 'pack', 'style', 'strap'].map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <input className="input" placeholder="SKU" value={v.sku ?? ''}
                      onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, sku: e.target.value } : x))} />
                    <input type="number" className="input" placeholder="Price" value={v.price ?? ''}
                      onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, price: e.target.value ? Number(e.target.value) : null } : x))} />
                    <input type="number" className="input" placeholder="Stock" value={v.stock ?? 0}
                      onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, stock: Number(e.target.value) } : x))} />
                    <button aria-label="Remove variant" className="p-2 text-smoke hover:text-oxblood-600"
                      onClick={() => setVariants(variants.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">SEO</h2>
            <Field label="SEO title"><input className="input" value={form.seo_title ?? ''} onChange={(e) => set('seo_title', e.target.value)} /></Field>
            <Field label="Meta description" hint="Aim for 150–160 characters">
              <textarea rows={2} className="input resize-none" value={form.seo_description ?? ''} onChange={(e) => set('seo_description', e.target.value)} />
            </Field>
            <Field label="OpenGraph image URL">
              <div className="flex gap-2">
                <input className="input" value={form.og_image_url ?? ''} onChange={(e) => set('og_image_url', e.target.value)} />
                <button onClick={() => setPickerFor('og')} className="btn-ghost btn-sm shrink-0">Pick</button>
              </div>
            </Field>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Pricing</h2>
            <Field label="MRP"><input type="number" className="input" value={form.mrp} onChange={(e) => set('mrp', e.target.value)} /></Field>
            <Field label="Selling price"><input type="number" className="input" value={form.price} onChange={(e) => set('price', e.target.value)} /></Field>
            <Field label="Sale price (optional)" hint="Leave blank when not on sale">
              <input type="number" className="input" value={form.sale_price ?? ''} onChange={(e) => set('sale_price', e.target.value || null)} />
            </Field>
            {off > 0 && (
              <p className="font-mono text-[10px] uppercase tracking-wideish text-brass">
                {off}% off · customer pays {formatPrice(Number(form.sale_price || form.price))}
              </p>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Visibility</h2>
            <Field label="Status">
              <select className="input" value={form.status} onChange={(e) => set('status', e.target.value)}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </Field>
            <Toggle checked={form.is_featured} onChange={(v) => set('is_featured', v)} label="Featured on homepage" />
            <Toggle checked={form.is_new_arrival} onChange={(v) => set('is_new_arrival', v)} label="New arrival" />
            <Toggle checked={form.is_limited} onChange={(v) => set('is_limited', v)} label="Limited run" />
            <Toggle checked={form.track_inventory} onChange={(v) => set('track_inventory', v)} label="Track inventory" />
            <Field label="Low stock threshold">
              <input type="number" className="input max-w-[120px]" value={form.low_stock_threshold}
                onChange={(e) => set('low_stock_threshold', e.target.value)} />
            </Field>
          </Card>

          <Card>
            <h2 className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Extras</h2>
            <Field label="Warranty"><input className="input" value={form.warranty ?? ''} onChange={(e) => set('warranty', e.target.value)} /></Field>
            <Field label="In the box" hint="Comma separated">
              <input className="input" value={(form.included_items ?? []).join(', ')}
                onChange={(e) => set('included_items', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} />
            </Field>
            <Field label="Tags" hint="Comma separated — used by search and filters">
              <input className="input" value={(form.tags ?? []).join(', ')}
                onChange={(e) => set('tags', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} />
            </Field>
          </Card>
        </aside>
      </div>

      {pickerFor && (
        <MediaPicker folder="products" multiple={pickerFor === 'gallery'}
          onClose={() => setPickerFor(null)}
          onPick={(urls) => {
            if (pickerFor === 'og') set('og_image_url', urls[0]);
            else setImages([...images, ...urls.map((url, i) => ({ url, alt: form.name, sort_order: images.length + i, is_primary: images.length === 0 && i === 0 }))]);
            setPickerFor(null);
          }} />
      )}
    </div>
  );
}
