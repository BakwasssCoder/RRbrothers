'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/toast';

export function AuthForm({ next = '/account', admin = false }: { next?: string; admin?: boolean }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { push } = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const sb = createClient();
    if (!sb) { setBusy(false); push('Sign-in is unavailable — the app is missing its Supabase configuration.', 'error'); return; }

    if (mode === 'signup') {
      const { error } = await sb.auth.signUp({
        email, password, options: { data: { full_name: name } },
      });
      setBusy(false);
      if (error) { push(error.message, 'error'); return; }
      push('Account created. Check your inbox if confirmation is required.');
      router.push(next); router.refresh();
      return;
    }

    const { error } = await sb.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) { push(error.message, 'error'); return; }
    router.push(next); router.refresh();
  }

  return (
    <div className="panel-hard bg-ink-800 p-6 md:p-8">
      <form onSubmit={submit} className="space-y-4">
        {mode === 'signup' && (
          <div>
            <label className="label" htmlFor="name">Full name</label>
            <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required />
        </div>
        <button disabled={busy} className="btn-primary w-full">
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign In' : 'Create Account'}
        </button>
      </form>

      {!admin && (
        <p className="mt-5 text-center font-mono text-[10px] uppercase tracking-wideish text-smoke">
          {mode === 'signin' ? "Don't have an account?" : 'Already have one?'}{' '}
          <button onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')} className="text-brass">
            {mode === 'signin' ? 'Create one' : 'Sign in'}
          </button>
        </p>
      )}
    </div>
  );
}
