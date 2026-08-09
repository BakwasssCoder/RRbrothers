import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = { title: 'Track Your Order' };

async function track(formData: FormData) {
  'use server';
  const number = String(formData.get('number') ?? '').trim().toUpperCase();
  const email = String(formData.get('email') ?? '').trim();
  if (!number || !email) return;
  redirect(`/order/${encodeURIComponent(number)}?e=${encodeURIComponent(email)}`);
}

export default function TrackPage() {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-16">
      <span className="kicker mb-4">Where is it?</span>
      <h1 className="text-center text-4xl tracking-tight md:text-6xl">Track Your Order</h1>
      <p className="mt-3 max-w-md text-center text-sm text-smoke">
        Enter your order number and the email you used at checkout.
      </p>
      <form action={track} className="mt-10 w-full max-w-md space-y-4">
        <div>
          <label className="label" htmlFor="number">Order number</label>
          <input id="number" name="number" required placeholder="RR-2026-000001" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required placeholder="your@email.com" className="input" />
        </div>
        <button className="btn-primary w-full">Track Order</button>
      </form>
    </div>
  );
}
