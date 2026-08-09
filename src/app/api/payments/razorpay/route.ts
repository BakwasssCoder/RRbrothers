import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Modular payment layer.
 * POST  { action: 'create' }  -> creates a provider order for an existing RR order
 * POST  { action: 'verify' }  -> verifies the signature server-side and marks the order paid
 *
 * Swap this file for Stripe/PhonePe/Cashfree without touching checkout — the
 * contract is the same: create → redirect/modal → verify.
 */

const CreateBody = z.object({ action: z.literal('create'), orderId: z.string().uuid() });
const VerifyBody = z.object({
  action: z.literal('verify'),
  orderId: z.string().uuid(),
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
});

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return NextResponse.json({ error: 'Payments are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.' }, { status: 501 });
  }

  const admin = createAdminClient();

  if (CreateBody.safeParse(json).success) {
    const { orderId } = CreateBody.parse(json);
    const { data: order } = await admin.from('orders')
      .select('id,order_number,total,email,phone,customer_name').eq('id', orderId).single();
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64'),
      },
      body: JSON.stringify({
        amount: Math.round(Number(order.total) * 100),
        currency: 'INR',
        receipt: order.order_number,
        notes: { order_id: order.id },
      }),
    });
    if (!res.ok) return NextResponse.json({ error: 'Payment gateway error' }, { status: 502 });
    const rp = await res.json();

    await admin.from('orders').update({ payment_reference: rp.id }).eq('id', order.id);
    return NextResponse.json({
      providerOrderId: rp.id, amount: rp.amount, currency: rp.currency,
      keyId, orderNumber: order.order_number,
      prefill: { name: order.customer_name, email: order.email, contact: order.phone },
    });
  }

  if (VerifyBody.safeParse(json).success) {
    const b = VerifyBody.parse(json);
    const expected = crypto.createHmac('sha256', keySecret)
      .update(`${b.razorpay_order_id}|${b.razorpay_payment_id}`).digest('hex');

    if (expected !== b.razorpay_signature) {
      await admin.from('orders').update({ payment_status: 'failed' }).eq('id', b.orderId);
      return NextResponse.json({ ok: false, error: 'Payment verification failed' }, { status: 400 });
    }

    await admin.from('orders').update({
      payment_status: 'paid', status: 'confirmed',
      payment_reference: b.razorpay_payment_id,
      payment_payload: { ...b },
    }).eq('id', b.orderId);

    await admin.from('notifications').insert({
      channel: 'email', template: 'payment_confirmed', payload: { order_id: b.orderId },
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
