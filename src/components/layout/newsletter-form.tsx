'use client';
import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setState('error'); setMsg('Enter a valid email'); return; }
    setState('busy');
    const sb = createClient();
    if (!sb) { setState('error'); setMsg('Signup is unavailable right now'); return; }
    const { error } = await sb.from('newsletter_subscribers').insert({ email: email.toLowerCase(), source: compact ? 'footer' : 'homepage' });
    if (error && !error.message.includes('duplicate')) { setState('error'); setMsg('Something went wrong'); return; }
    setState('done');
  }

  if (state === 'done') {
    return (
      <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wideish text-brass">
        <Check size={14} /> You're in.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className={compact ? '' : 'mx-auto flex w-full max-w-md gap-0'}>
      <div className={compact ? 'flex' : 'flex w-full'}>
        <label htmlFor={compact ? 'nl-footer' : 'nl-main'} className="sr-only">Email address</label>
        <input id={compact ? 'nl-footer' : 'nl-main'} type="email" value={email} required
          onChange={(e) => { setEmail(e.target.value); setState('idle'); }}
          placeholder="your@email.com"
          className="input flex-1 border-r-0" />
        <button type="submit" disabled={state === 'busy'} aria-label="Subscribe"
          className="flex items-center justify-center border border-brass bg-brass px-4 text-ink transition-colors hover:bg-brass-300 disabled:opacity-50">
          <ArrowRight size={16} />
        </button>
      </div>
      {state === 'error' && <p className="mt-2 font-mono text-[10px] uppercase tracking-wideish text-oxblood-600">{msg}</p>}
    </form>
  );
}
