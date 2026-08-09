'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Check, Lock, Tag, X, Truck, Banknote, CreditCard } from 'lucide-react';
import { useCart } from '@/components/providers/cart-provider';
import { useToast } from '@/components/ui/toast';
import { EmptyState } from '@/components/ui/empty-state';
import { formatPrice, cn } from '@/lib/utils';
import { computeTotals } from '@/lib/pricing';
import type { Address, SiteSettings } from '@/lib/types';

const STEPS = ['Contact', 'Delivery', 'Payment'] as const;

const EMPTY_ADDRESS: Address = {
  full_name: '', phone: '', line1: '', line2: '', landmark: '',
  city: '', state: '', pincode: '', country: 'India',
};

export function CheckoutFlow({ settings, profile, addresses, initialCoupon, isLoggedIn }: {
  settings: SiteSettings;
  profile: { full_name: string | null; email: string | null; phone: string | null } | null;
  addresses: Address[];
  initialCoupon: string | null;
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const { lines, subtotal, mrpTotal, clear, hydrated } = useCart();
  const { push } = useToast();

  const [step, setStep] = useState(0);
  const [contact, setContact] = useState({
    name: profile?.full_name ?? '', email: profile?.email ?? '', phone: profile?.phone ?? '',
  });
  const [address, setAddress] = useState<Address>(addresses[0] ?? EMPTY_ADDRESS);
  const [express, setExpress] = useState(false);
  const [method, setMethod] = useState<'razorpay' | 'cod'>(settings.cod_enabled ? 'cod' : 'razorpay');
  const [code, setCode] = useState(initialCoupon ?? '');
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (initialCoupon && subtotal > 0 && !applied) void applyCoupon(initialCoupon);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  if (!hydrated) return <div className="container-x py-20"><div className="skeleton h-96 w-full" /></div>;

  if (!lines.length) {
    return <div className="container-x"><EmptyState title="Your bag is empty."
      copy="Add something before checking out." ctaLabel="Browse the Archive" ctaUrl="/shop" /></div>;
  }

  const totals = computeTotals(subtotal, mrpTotal, settings, {
    discount: applied?.discount ?? 0, cod: method === 'cod', express,
  });

  async function applyCoupon(c?: string) {
    const value = (c ?? code).trim();
    if (!value) return;
    const res = await fetch('/api/coupon', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: value, subtotal, email: contact.email || undefined }),
    });
    const json = await res.json();
    if (!json.valid) { push(json.error ?? 'Invalid coupon', 'error'); return; }
    setApplied({ code: json.code, discount: json.discount });
    push(`${json.code} applied`);
  }

  function validateStep(i: number) {
    if (i === 0) {
      if (contact.name.trim().length < 2) return 'Enter your full name';
      if (!/^\S+@\S+\.\S+$/.test(contact.email)) return 'Enter a valid email';
      if (contact.phone.replace(/\D/g, '').length < 10) return 'Enter a valid phone number';
    }
    if (i === 1) {
      if (address.line1.trim().length < 3) return 'Enter your address';
      if (address.city.trim().length < 2) return 'Enter your city';
      if (address.state.trim().length < 2) return 'Enter your state';
      if (!/^\d{6}$/.test(address.pincode)) return 'Enter a valid 6-digit pincode';
    }
    return null;
  }

  function next() {
    const err = validateStep(step);
    if (err) { push(err, 'error'); return; }
    if (step === 1 && !address.full_name) setAddress((a) => ({ ...a, full_name: contact.name, phone: contact.phone }));
    setStep((s) => Math.min(s + 1, 2));
  }

  async function placeOrder() {
    for (let i = 0; i < 2; i++) {
      const err = validateStep(i);
      if (err) { setStep(i); push(err, 'error'); return; }
    }
    setBusy(true);
    const res = await fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: contact.email, phone: contact.phone, customerName: contact.name,
        address: { ...address, full_name: address.full_name || contact.name, phone: address.phone || contact.phone },
        items: lines.map((l) => ({
          productId: l.productId, variantId: l.variantId ?? null,
          giftSetId: l.giftSetId, quantity: l.quantity,
        })),
        couponCode: applied?.code ?? null,
        paymentMethod: method, express, note: note || null,
      }),
    });
    const json = await res.json();

    if (!res.ok) { setBusy(false); push(json.error ?? 'Could not place order', 'error'); return; }

    if (method === 'cod') {
      clear();
      router.push(`/order/${json.orderNumber}?placed=1&e=${encodeURIComponent(contact.email)}`);
      return;
    }

    // Prepaid: ask the payment layer for a provider order.
    const pay = await fetch('/api/payments/razorpay', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', orderId: json.orderId }),
    });
    const payJson = await pay.json();
    setBusy(false);

    if (!pay.ok) {
      push(payJson.error ?? 'Payment unavailable — order saved as pending.', 'error');
      clear();
      router.push(`/order/${json.orderNumber}?placed=1&payment=pending&e=${encodeURIComponent(contact.email)}`);
      return;
    }

    await openRazorpay(payJson, json.orderId, json.orderNumber);
  }

  async function openRazorpay(cfg: any, orderId: string, orderNumber: string) {
    await loadScript('https://checkout.razorpay.com/v1/checkout.js');
    const rz = new (window as any).Razorpay({
      key: cfg.keyId, amount: cfg.amount, currency: cfg.currency,
      name: settings.brand_name, description: `Order ${orderNumber}`,
      order_id: cfg.providerOrderId, prefill: cfg.prefill,
      theme: { color: settings.accent_color },
      handler: async (resp: any) => {
        const v = await fetch('/api/payments/razorpay', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'verify', orderId, ...resp }),
        });
        if (v.ok) { clear(); router.push(`/order/${orderNumber}?placed=1&e=${encodeURIComponent(contact.email)}`); }
        else push('Payment could not be verified.', 'error');
      },
      modal: { ondismiss: () => push('Payment cancelled — your order is saved as pending.', 'error') },
    });
    rz.open();
  }

  return (
    <div className="container-x py-8 md:py-14">
      <div className="mb-10 flex items-center justify-between">
        <h1 className="text-3xl tracking-tight md:text-5xl">Checkout</h1>
        <Link href="/cart" className="font-mono text-[10px] uppercase tracking-wideish text-brass">← Back to bag</Link>
      </div>

      <ol className="mb-10 flex items-center gap-2 md:gap-4">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2 md:gap-3">
            <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center border font-mono text-[10px]',
              i < step ? 'border-brass bg-brass text-ink' : i === step ? 'border-brass text-brass' : 'border-bone/25 text-smoke')}>
              {i < step ? <Check size={12} strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn('font-mono text-[10px] uppercase tracking-wideish',
              i <= step ? 'text-bone' : 'text-smoke')}>{s}</span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-bone/15" aria-hidden />}
          </li>
        ))}
      </ol>

      <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-16">
        <div>
          {step === 0 && (
            <Section title="Contact">
              {!isLoggedIn && (
                <p className="mb-5 border border-bone/15 bg-ink-800 p-3 font-mono text-[10px] uppercase tracking-wideish text-smoke">
                  Checking out as a guest. <Link href="/login?next=/checkout" className="text-brass">Sign in</Link> to save your details.
                </p>
              )}
              <Field label="Full name" value={contact.name} onChange={(v) => setContact({ ...contact, name: v })} autoComplete="name" />
              <Field label="Email" type="email" value={contact.email} onChange={(v) => setContact({ ...contact, email: v })} autoComplete="email" />
              <Field label="Phone" type="tel" value={contact.phone} onChange={(v) => setContact({ ...contact, phone: v })} autoComplete="tel" />
              <button onClick={next} className="btn-primary mt-6">Continue to Delivery</button>
            </Section>
          )}

          {step === 1 && (
            <Section title="Delivery">
              {addresses.length > 0 && (
                <div className="mb-6 space-y-2">
                  {addresses.map((a) => (
                    <button key={a.id} onClick={() => setAddress(a)}
                      className={cn('block w-full border p-3 text-left', address.id === a.id ? 'border-brass' : 'border-bone/20')}>
                      <p className="font-mono text-[10px] uppercase tracking-wideish">{a.label} · {a.full_name}</p>
                      <p className="mt-1 text-xs text-smoke">{a.line1}, {a.city}, {a.state} {a.pincode}</p>
                    </button>
                  ))}
                  <button onClick={() => setAddress({ ...EMPTY_ADDRESS })}
                    className="font-mono text-[10px] uppercase tracking-wideish text-brass">+ Use a new address</button>
                </div>
              )}
              <Field label="Address line 1" value={address.line1} onChange={(v) => setAddress({ ...address, line1: v })} autoComplete="address-line1" />
              <Field label="Apartment, floor (optional)" value={address.line2 ?? ''} onChange={(v) => setAddress({ ...address, line2: v })} autoComplete="address-line2" />
              <Field label="Landmark (optional)" value={address.landmark ?? ''} onChange={(v) => setAddress({ ...address, landmark: v })} />
              <div className="grid gap-4 md:grid-cols-3">
                <Field label="City" value={address.city} onChange={(v) => setAddress({ ...address, city: v })} autoComplete="address-level2" />
                <Field label="State" value={address.state} onChange={(v) => setAddress({ ...address, state: v })} autoComplete="address-level1" />
                <Field label="Pincode" value={address.pincode} onChange={(v) => setAddress({ ...address, pincode: v.replace(/\D/g, '').slice(0, 6) })} autoComplete="postal-code" inputMode="numeric" />
              </div>

              <fieldset className="mt-6">
                <legend className="label">Shipping method</legend>
                <div className="space-y-2">
                  <Choice checked={!express} onClick={() => setExpress(false)}
                    icon={<Truck size={16} />} title="Standard (5–7 days)"
                    sub={totals.subtotal >= settings.free_shipping_threshold ? 'Free' : formatPrice(settings.shipping_fee)} />
                  <Choice checked={express} onClick={() => setExpress(true)}
                    icon={<Truck size={16} />} title="Express (2–3 days)" sub={formatPrice(settings.express_shipping_fee)} />
                </div>
              </fieldset>

              <div className="mt-6">
                <label className="label" htmlFor="note">Order note (optional)</label>
                <textarea id="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="input resize-none" />
              </div>

              <div className="mt-6 flex gap-3">
                <button onClick={() => setStep(0)} className="btn-ghost">Back</button>
                <button onClick={next} className="btn-primary flex-1">Continue to Payment</button>
              </div>
            </Section>
          )}

          {step === 2 && (
            <Section title="Payment">
              <div className="space-y-2">
                <Choice checked={method === 'razorpay'} onClick={() => setMethod('razorpay')}
                  icon={<CreditCard size={16} />} title="Pay online"
                  sub="UPI · Cards · Net banking · Wallets" />
                {settings.cod_enabled && (
                  <Choice checked={method === 'cod'} onClick={() => setMethod('cod')}
                    icon={<Banknote size={16} />} title="Cash on delivery"
                    sub={settings.cod_fee > 0 ? `+ ${formatPrice(settings.cod_fee)} handling fee` : 'No extra fee'} />
                )}
              </div>

              <div className="mt-6 border border-bone/15 bg-ink-800 p-4">
                <p className="font-mono text-[10px] uppercase tracking-wideish text-smoke">Delivering to</p>
                <p className="mt-2 text-sm">{address.full_name || contact.name} · {address.phone || contact.phone}</p>
                <p className="text-sm text-smoke">{address.line1}{address.line2 ? `, ${address.line2}` : ''}, {address.city}, {address.state} {address.pincode}</p>
                <button onClick={() => setStep(1)} className="mt-3 font-mono text-[10px] uppercase tracking-wideish text-brass">Change</button>
              </div>

              <div className="mt-6 flex gap-3">
                <button onClick={() => setStep(1)} className="btn-ghost">Back</button>
                <button onClick={placeOrder} disabled={busy} className="btn-brass flex-1">
                  <Lock size={14} />{busy ? 'Placing order…' : `Place Order · ${formatPrice(totals.total)}`}
                </button>
              </div>
            </Section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="panel-hard bg-ink-800 p-5">
            <h2 className="font-display text-base uppercase tracking-wideish">Your Order</h2>
            <div className="mt-4 max-h-64 space-y-3 overflow-y-auto">
              {lines.map((l) => (
                <div key={l.key} className="flex gap-3">
                  <span className="relative h-16 w-13 shrink-0 overflow-hidden border border-bone/15 bg-ink" style={{ width: 52 }}>
                    {l.image && <Image src={l.image} alt="" fill sizes="52px" className="object-cover" />}
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center bg-brass px-1 font-mono text-[9px] text-ink">{l.quantity}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-xs uppercase tracking-tight">{l.name}</p>
                    {l.variantName && <p className="font-mono text-[9px] uppercase tracking-wideish text-smoke">{l.variantName}</p>}
                  </div>
                  <span className="font-mono text-xs">{formatPrice(l.price * l.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-bone/10 pt-4">
              {applied ? (
                <div className="mb-3 flex items-center justify-between border border-brass bg-brass/10 px-3 py-2">
                  <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wideish text-brass"><Tag size={11} />{applied.code}</span>
                  <button onClick={() => setApplied(null)} aria-label="Remove coupon"><X size={12} /></button>
                </div>
              ) : (
                <div className="mb-3 flex">
                  <label htmlFor="co-coupon" className="sr-only">Coupon</label>
                  <input id="co-coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="Coupon code" className="input border-r-0 py-2 text-xs" />
                  <button onClick={() => applyCoupon()} className="border border-l-0 border-bone/25 px-3 font-mono text-[10px] uppercase tracking-wideish hover:border-brass hover:text-brass">Apply</button>
                </div>
              )}

              <dl className="space-y-2">
                <Row label="Subtotal" value={formatPrice(totals.subtotal)} />
                {totals.discount > 0 && <Row label="Discount" value={`− ${formatPrice(totals.discount)}`} accent />}
                <Row label="Shipping" value={totals.shipping === 0 ? 'FREE' : formatPrice(totals.shipping)} />
                {totals.codFee > 0 && <Row label="COD fee" value={formatPrice(totals.codFee)} />}
              </dl>
              <div className="my-3 rule" />
              <div className="flex items-baseline justify-between">
                <span className="font-display uppercase tracking-wideish">Total</span>
                <span className="font-display text-xl text-brass">{formatPrice(totals.total)}</span>
              </div>
              {totals.savings > 0 && (
                <p className="mt-2 font-mono text-[10px] uppercase tracking-wideish text-brass">You save {formatPrice(totals.savings)}</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-5 font-mono text-[10px] uppercase tracking-ultra text-brass">{title}</h2>
      {children}
    </section>
  );
}

type FieldProps = {
  label: string; value: string; onChange: (v: string) => void; type?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type'>;

function Field({ label, value, onChange, type = 'text', ...rest }: FieldProps) {
  const id = label.toLowerCase().replace(/[^a-z]/g, '-');
  return (
    <div className="mb-4">
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="input" {...rest} />
    </div>
  );
}

function Choice({ checked, onClick, icon, title, sub }: {
  checked: boolean; onClick: () => void; icon: React.ReactNode; title: string; sub: string;
}) {
  return (
    <button onClick={onClick} aria-pressed={checked}
      className={cn('flex w-full items-center gap-3 border p-4 text-left transition-colors',
        checked ? 'border-brass bg-brass/5' : 'border-bone/20 hover:border-bone/40')}>
      <span className={cn('flex h-4 w-4 items-center justify-center rounded-full border', checked ? 'border-brass' : 'border-bone/40')}>
        {checked && <span className="h-2 w-2 rounded-full bg-brass" />}
      </span>
      <span className={checked ? 'text-brass' : 'text-smoke'}>{icon}</span>
      <span className="flex-1">
        <span className="block font-display text-sm uppercase tracking-wideish">{title}</span>
        <span className="block font-mono text-[10px] uppercase tracking-wideish text-smoke">{sub}</span>
      </span>
    </button>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="font-mono text-[10px] uppercase tracking-wideish text-smoke">{label}</dt>
      <dd className={`font-mono text-xs ${accent ? 'text-brass' : 'text-bone'}`}>{value}</dd>
    </div>
  );
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src; s.onload = () => resolve(); s.onerror = () => reject();
    document.body.appendChild(s);
  });
}
