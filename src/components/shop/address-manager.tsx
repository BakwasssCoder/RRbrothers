'use client';
import { useState } from 'react';
import { Plus, Trash2, Star } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/toast';
import type { Address } from '@/lib/types';

const EMPTY: Address = { label: 'Home', full_name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India' };

export function AddressManager({ initial, userId }: { initial: Address[]; userId: string }) {
  const [list, setList] = useState<Address[]>(initial);
  const [draft, setDraft] = useState<Address | null>(null);
  const { push } = useToast();
  const sb = createClient();

  async function save() {
    if (!draft || !sb) return;
    const { data, error } = await sb.from('addresses')
      .insert({ ...draft, user_id: userId }).select().single();
    if (error) { push('Could not save address', 'error'); return; }
    setList([...list, data as Address]); setDraft(null); push('Address saved');
  }

  async function remove(id: string) {
    if (!sb) return;
    const { error } = await sb.from('addresses').delete().eq('id', id);
    if (error) { push('Could not delete', 'error'); return; }
    setList(list.filter((a) => a.id !== id)); push('Address removed');
  }

  async function makeDefault(id: string) {
    if (!sb) return;
    await sb.from('addresses').update({ is_default: false }).eq('user_id', userId);
    await sb.from('addresses').update({ is_default: true }).eq('id', id);
    setList(list.map((a) => ({ ...a, is_default: a.id === id })));
    push('Default address updated');
  }

  return (
    <div className="space-y-5">
      {list.map((a) => (
        <div key={a.id} className="panel flex items-start justify-between p-5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wideish text-brass">
              {a.label}{a.is_default && ' · Default'}
            </p>
            <p className="mt-2 font-display text-sm uppercase tracking-tight">{a.full_name}</p>
            <p className="mt-1 text-xs leading-relaxed text-smoke">
              {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}
            </p>
          </div>
          <div className="flex gap-2">
            {!a.is_default && (
              <button onClick={() => makeDefault(a.id!)} aria-label="Set as default" className="p-2 text-smoke hover:text-brass"><Star size={14} /></button>
            )}
            <button onClick={() => remove(a.id!)} aria-label="Delete address" className="p-2 text-smoke hover:text-oxblood-600"><Trash2 size={14} /></button>
          </div>
        </div>
      ))}

      {draft ? (
        <div className="panel space-y-4 p-5">
          {([['label', 'Label'], ['full_name', 'Full name'], ['phone', 'Phone'], ['line1', 'Address line 1'],
             ['line2', 'Apartment (optional)'], ['city', 'City'], ['state', 'State'], ['pincode', 'Pincode']] as const).map(([k, label]) => (
            <div key={k}>
              <label className="label" htmlFor={`a-${k}`}>{label}</label>
              <input id={`a-${k}`} className="input" value={(draft as any)[k] ?? ''}
                onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
            </div>
          ))}
          <div className="flex gap-2">
            <button onClick={save} className="btn-primary btn-sm">Save Address</button>
            <button onClick={() => setDraft(null)} className="btn-ghost btn-sm">Cancel</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setDraft({ ...EMPTY })} className="btn-ghost"><Plus size={14} /> Add Address</button>
      )}
    </div>
  );
}
