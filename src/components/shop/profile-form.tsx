'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/toast';

export function ProfileForm({ profile }: { profile: any }) {
  const [name, setName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [optIn, setOptIn] = useState(profile?.marketing_opt_in ?? true);
  const [busy, setBusy] = useState(false);
  const { push } = useToast();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const sb = createClient();
    if (!sb) { setBusy(false); push('Could not save', 'error'); return; }
    const { error } = await sb.from('profiles')
      .update({ full_name: name, phone, marketing_opt_in: optIn }).eq('id', profile.id);
    setBusy(false);
    push(error ? 'Could not save' : 'Profile updated', error ? 'error' : 'ok');
  }

  return (
    <form onSubmit={save} className="panel max-w-md space-y-4 p-6">
      <div>
        <label className="label" htmlFor="p-name">Full name</label>
        <input id="p-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="p-phone">Phone</label>
        <input id="p-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="p-email">Email</label>
        <input id="p-email" className="input opacity-60" value={profile?.email ?? ''} disabled />
      </div>
      <label className="flex items-center gap-2.5 text-xs text-smoke">
        <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="accent-brass" />
        Email me about new drops and offers
      </label>
      <button disabled={busy} className="btn-primary btn-sm">{busy ? 'Saving…' : 'Save Changes'}</button>
    </form>
  );
}
