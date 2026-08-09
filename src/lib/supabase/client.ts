'use client';
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

let cached: SupabaseClient | null | undefined;

/**
 * Browser Supabase client.
 *
 * Returns `null` instead of throwing when the public env vars are missing.
 * `NEXT_PUBLIC_*` values are inlined at build time, so a project deployed
 * before those variables were configured would otherwise crash the entire
 * React tree on mount. Callers must handle null.
 */
export function createClient(): SupabaseClient | null {
  if (cached !== undefined) return cached;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.error(
      '[supabase] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are missing from the ' +
      'client bundle. Add them in Vercel → Settings → Environment Variables (all environments), ' +
      'then redeploy — these are inlined at build time, so an existing build will not pick them up.'
    );
    cached = null;
    return null;
  }

  try {
    cached = createBrowserClient(url, key);
  } catch (e) {
    console.error('[supabase] Could not create the browser client:', e);
    cached = null;
  }
  return cached;
}
