import { AlertTriangle } from 'lucide-react';

/**
 * Shown instead of a blank homepage when the storefront cannot reach its
 * database — almost always a missing environment variable on the host.
 */
export function SetupNotice() {
  return (
    <section className="container-x flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
      <AlertTriangle size={32} className="mb-6 text-brass" aria-hidden />
      <span className="kicker mb-3">Setup required</span>
      <h1 className="text-3xl leading-tight tracking-tight md:text-5xl">The store isn&apos;t connected yet.</h1>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-smoke">
        RR BROTHERS is deployed, but it can&apos;t reach its database — so there are no products,
        categories or homepage sections to show.
      </p>

      <div className="panel mt-10 max-w-xl p-6 text-left">
        <p className="mb-4 font-mono text-[10px] uppercase tracking-ultra text-brass">Fix it in two steps</p>
        <ol className="space-y-4 text-sm text-bone/80">
          <li>
            <strong className="text-bone">1. Add the environment variables.</strong>
            <p className="mt-1 text-smoke">
              On Vercel: Settings → Environment Variables. Add all four, ticked for
              Production, Preview <em>and</em> Development.
            </p>
            <ul className="mt-2 space-y-1 font-mono text-[11px] text-brass">
              <li>NEXT_PUBLIC_SUPABASE_URL</li>
              <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
              <li>SUPABASE_SERVICE_ROLE_KEY</li>
              <li>NEXT_PUBLIC_SITE_URL</li>
            </ul>
          </li>
          <li>
            <strong className="text-bone">2. Redeploy without the build cache.</strong>
            <p className="mt-1 text-smoke">
              Deployments → latest → ⋯ → Redeploy, and untick &ldquo;Use existing Build Cache&rdquo;.
              The <code className="text-brass">NEXT_PUBLIC_</code> values are baked into the bundle at
              build time, so an older build will never pick them up.
            </p>
          </li>
        </ol>
        <p className="mt-5 border-t border-bone/10 pt-4 font-mono text-[10px] uppercase tracking-wideish text-smoke">
          Already set? Check that the migrations in supabase/migrations ran successfully.
        </p>
      </div>
    </section>
  );
}
