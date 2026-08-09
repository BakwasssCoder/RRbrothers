import type { Metadata } from 'next';
import { AuthForm } from '@/components/shop/auth-form';

export const metadata: Metadata = { title: 'Sign In', robots: { index: false } };

export default function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  return (
    <div className="container-x flex min-h-[70vh] items-center justify-center py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="kicker mb-3">Members</span>
          <h1 className="text-4xl tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-smoke">Sign in to track orders and keep your wishlist.</p>
        </div>
        <AuthForm next={searchParams.next ?? '/account'} />
      </div>
    </div>
  );
}
