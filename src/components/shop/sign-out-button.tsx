'use client';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => { await createClient()?.auth.signOut(); router.push('/'); router.refresh(); }}
      className="inline-flex shrink-0 items-center gap-2 border border-bone/20 px-4 py-2.5 font-mono text-[10px] uppercase tracking-wideish text-smoke hover:border-oxblood hover:text-oxblood-600 lg:border-0 lg:border-l-2 lg:px-3">
      <LogOut size={12} /> Sign out
    </button>
  );
}
