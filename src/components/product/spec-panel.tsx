import type { CategoryAttribute, CategoryKind, Product } from '@/lib/types';
import { attrLabel, titleCase } from '@/lib/utils';

/**
 * One design system, five personalities.
 * The rows come from category_attributes, so a new category needs no code.
 */
export function SpecPanel({ product, attributes }:
  { product: Product; attributes: CategoryAttribute[] }) {
  const kind = (product.category?.kind ?? 'generic') as CategoryKind;
  const entries = Object.entries(product.attributes ?? {});
  if (!entries.length) return null;

  const defByKey = new Map(attributes.map((a) => [a.key, a]));
  const groups = new Map<string, { label: string; value: unknown }[]>();

  for (const [key, value] of entries) {
    if (value == null || value === '' || (Array.isArray(value) && !value.length)) continue;
    const def = defByKey.get(key);
    // pyramid notes get their own visual treatment below
    if (kind === 'perfume' && ['top_notes', 'heart_notes', 'base_notes'].includes(key)) continue;
    const group = def?.group_name ?? 'Specifications';
    const row = { label: def?.label ?? titleCase(key), value };
    groups.set(group, [...(groups.get(group) ?? []), row]);
  }

  const heading =
    kind === 'watch' ? 'TECHNICAL SPECIFICATION'
    : kind === 'perfume' ? 'THE PROFILE'
    : kind === 'attar' ? 'NOTES & HERITAGE'
    : kind === 'eyewear' ? 'FRAME SPECIFICATION'
    : kind === 'accessory' ? 'MATERIAL & CRAFT'
    : 'SPECIFICATIONS';

  return (
    <section className="panel-hard mt-10 bg-ink-800 p-6 md:p-8">
      <div className="mb-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-brass/40" aria-hidden />
        <h2 className="font-mono text-[10px] uppercase tracking-ultra text-brass">{heading}</h2>
        <span className="h-px flex-1 bg-brass/40" aria-hidden />
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        {Array.from(groups.entries()).map(([group, rows]) => (
          <div key={group}>
            <h3 className="mb-3 font-mono text-[9px] uppercase tracking-ultra text-smoke">{group}</h3>
            <dl className="space-y-0">
              {rows.map((r) => (
                <div key={r.label} className="flex justify-between gap-6 border-b border-bone/10 py-2.5 last:border-0">
                  <dt className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{r.label}</dt>
                  <dd className="text-right font-mono text-[10px] uppercase tracking-wideish text-bone">{attrLabel(r.value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      {product.included_items?.length ? (
        <div className="mt-8 border-t border-bone/10 pt-6">
          <h3 className="mb-3 font-mono text-[9px] uppercase tracking-ultra text-smoke">In the box</h3>
          <ul className="flex flex-wrap gap-2">
            {product.included_items.map((it) => (
              <li key={it} className="border border-bone/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wideish">{it}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

/** Fragrance pyramid: top → heart → base. */
export function FragrancePyramid({ product }: { product: Product }) {
  const a = product.attributes ?? {};
  const rows = [
    { label: 'Top Notes', key: 'top_notes' },
    { label: 'Heart Notes', key: 'heart_notes' },
    { label: 'Base Notes', key: 'base_notes' },
  ].map((r) => ({ ...r, values: toArray(a[r.key]) })).filter((r) => r.values.length);

  if (!rows.length) return null;

  return (
    <section className="mt-10 border border-bone/20 bg-[radial-gradient(ellipse_at_50%_0%,rgba(201,162,39,0.12),transparent_65%)] p-6 md:p-10">
      <h2 className="mb-8 text-center font-mono text-[10px] uppercase tracking-ultra text-brass">The Fragrance Pyramid</h2>
      <div className="mx-auto max-w-md space-y-1">
        {rows.map((r, i) => (
          <div key={r.key}>
            <div className="mx-auto border border-bone/20 bg-ink/60 px-5 py-5 text-center backdrop-blur-sm"
              style={{ width: `${100 - i * 12}%` }}>
              <p className="font-mono text-[9px] uppercase tracking-ultra text-brass">{r.label}</p>
              <p className="mt-2 font-display text-base uppercase leading-snug tracking-wideish md:text-lg">
                {r.values.join(' · ')}
              </p>
            </div>
            {i < rows.length - 1 && <p className="py-1 text-center text-brass" aria-hidden>↓</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function toArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === 'string' && v.trim()) return v.split(',').map((s) => s.trim());
  return [];
}
