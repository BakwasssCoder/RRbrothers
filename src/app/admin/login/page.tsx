import { AuthForm } from '@/components/shop/auth-form';

export const dynamic = 'force-dynamic';

export default function AdminLoginPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-2xl tracking-[0.18em]">RR<span className="text-brass">·</span>BROTHERS</p>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-ultra text-brass">Admin Console</p>
        </div>
        {searchParams.error === 'forbidden' && (
          <p className="mb-4 border border-oxblood bg-oxblood/20 p-3 font-mono text-[10px] uppercase tracking-wideish">
            That account does not have admin access.
          </p>
        )}
        <AuthForm next={searchParams.next ?? '/admin'} admin />
        <p className="mt-6 text-center font-mono text-[9px] uppercase tracking-wideish text-smoke">
          First time? Sign up on the storefront, then run<br />
          <code className="text-brass">select public.make_admin(&apos;your@email.com&apos;);</code><br />
          in the Supabase SQL editor.
        </p>
      </div>
    </div>
  );
}
