'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronUp, ChevronDown, Pencil, X, Eye, EyeOff, Save } from 'lucide-react';
import { upsertRow, reorderHomepage } from '@/lib/admin/actions';
import { useToast } from '@/components/ui/toast';
import { Card, Field, Toggle } from '@/components/admin/ui';
import type { HomepageSection } from '@/lib/types';

const LABELS: Record<string, string> = {
  hero: 'Hero', shop_world: 'Shop the World', featured: 'Featured Products',
  watches: 'Watch Campaign', fragrance: 'Fragrance Campaign', attar: 'Attar Campaign',
  eyewear: 'Eyewear Campaign', new: 'New Arrivals', best: 'Best Sellers',
  giftsets: 'Gift Sets', story: 'Brand Story', trust: 'Why RR Brothers',
  reviews: 'Reviews', newsletter: 'Newsletter',
};

export function HomepageEditor({ sections }: { sections: HomepageSection[] }) {
  const [list, setList] = useState(sections);
  const [editing, setEditing] = useState<HomepageSection | null>(null);
  const [busy, setBusy] = useState(false);
  const { push } = useToast();
  const router = useRouter();

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    setList(next.map((s, idx) => ({ ...s, sort_order: idx + 1 })));
  }

  async function saveOrder() {
    setBusy(true);
    await reorderHomepage(list.map((s, i) => ({ id: s.id, sort_order: i + 1 })));
    setBusy(false); push('Section order saved'); router.refresh();
  }

  async function toggleEnabled(s: HomepageSection) {
    const res = await upsertRow('homepage_sections', { is_enabled: !s.is_enabled }, s.id);
    if (!res.ok) { push(res.error ?? 'Failed', 'error'); return; }
    setList(list.map((x) => x.id === s.id ? { ...x, is_enabled: !x.is_enabled } : x));
    push(s.is_enabled ? 'Section hidden' : 'Section shown');
    router.refresh();
  }

  async function saveSection() {
    if (!editing) return;
    setBusy(true);
    let config = editing.config;
    if (typeof config === 'string') {
      try { config = JSON.parse(config); } catch { push('Config is not valid JSON', 'error'); setBusy(false); return; }
    }
    const res = await upsertRow('homepage_sections', {
      title: editing.title, subtitle: editing.subtitle, kicker: editing.kicker,
      cta_label: editing.cta_label, cta_url: editing.cta_url, config,
    }, editing.id);
    setBusy(false);
    if (!res.ok) { push(res.error ?? 'Could not save', 'error'); return; }
    push('Section updated'); setEditing(null); router.refresh();
  }

  return (
    <div className="p-5 md:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl font-mono text-[10px] uppercase tracking-wideish text-smoke">
          Reorder, hide or rewrite any homepage section. Changes go live immediately.
        </p>
        <button onClick={saveOrder} disabled={busy} className="btn-brass btn-sm"><Save size={13} /> Save Order</button>
      </div>

      <div className="space-y-2">
        {list.map((s, i) => (
          <Card key={s.id} className={s.is_enabled ? '' : 'opacity-50'}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-col">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="p-0.5 text-smoke hover:text-brass disabled:opacity-25"><ChevronUp size={14} /></button>
                <button onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Move down" className="p-0.5 text-smoke hover:text-brass disabled:opacity-25"><ChevronDown size={14} /></button>
              </div>
              <span className="font-mono text-[10px] text-smoke">{String(i + 1).padStart(2, '0')}</span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm uppercase tracking-tight">{LABELS[s.key] ?? s.key}</p>
                <p className="truncate font-mono text-[9px] uppercase tracking-wideish text-smoke">
                  {s.title ?? '—'}{s.kicker ? ` · ${s.kicker}` : ''}
                </p>
              </div>
              <button onClick={() => toggleEnabled(s)} aria-label={s.is_enabled ? 'Hide section' : 'Show section'}
                className="p-2 text-smoke hover:text-brass">
                {s.is_enabled ? <Eye size={15} /> : <EyeOff size={15} />}
              </button>
              <button onClick={() => setEditing({ ...s })} aria-label="Edit section" className="p-2 text-smoke hover:text-brass"><Pencil size={15} /></button>
            </div>
          </Card>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-ink/85 backdrop-blur-sm" onClick={() => setEditing(null)} />
          <div className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto border-2 border-bone/25 bg-ink-800">
            <header className="sticky top-0 flex items-center justify-between border-b border-bone/15 bg-ink-800 px-5 py-3">
              <h2 className="font-display uppercase tracking-wideish">{LABELS[editing.key] ?? editing.key}</h2>
              <button onClick={() => setEditing(null)} aria-label="Close"><X size={18} /></button>
            </header>
            <div className="p-5">
              <Field label="Kicker" hint="Small uppercase label above the title">
                <input className="input" value={editing.kicker ?? ''} onChange={(e) => setEditing({ ...editing, kicker: e.target.value })} />
              </Field>
              <Field label="Title">
                <input className="input" value={editing.title ?? ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
              </Field>
              <Field label="Subtitle">
                <textarea rows={3} className="input resize-none" value={editing.subtitle ?? ''} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} />
              </Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="CTA label">
                  <input className="input" value={editing.cta_label ?? ''} onChange={(e) => setEditing({ ...editing, cta_label: e.target.value })} />
                </Field>
                <Field label="CTA link">
                  <input className="input" value={editing.cta_url ?? ''} onChange={(e) => setEditing({ ...editing, cta_url: e.target.value })} />
                </Field>
              </div>
              <Field label="Advanced config (JSON)"
                hint="Section-specific data — tiles, image URLs, item limits, trust items.">
                <textarea rows={10} className="input resize-none font-mono text-[11px]"
                  value={typeof editing.config === 'string' ? editing.config : JSON.stringify(editing.config, null, 2)}
                  onChange={(e) => setEditing({ ...editing, config: e.target.value as any })} />
              </Field>
            </div>
            <footer className="sticky bottom-0 flex justify-end gap-2 border-t border-bone/15 bg-ink-800 px-5 py-3">
              <button onClick={() => setEditing(null)} className="btn-ghost btn-sm">Cancel</button>
              <button onClick={saveSection} disabled={busy} className="btn-brass btn-sm">{busy ? 'Saving…' : 'Save Section'}</button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
