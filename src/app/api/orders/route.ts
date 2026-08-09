import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { computeTotals } from '@/lib/pricing';
import type { SiteSettings } from '@/lib/types';

const AddressSchema = z.object({
  full_name: z.string().min(2), phone: z.string().min(8),
  line1: z.string().min(3), line2: z.string().optional().nullable(),
  landmark: z.string().optional().nullable(),
  city: z.string().min(2), state: z.string().min(2),
  pincode: z.string().min(4), country: z.string().default('India'),
});

const Body = z.object({
  email: z.string().email(),
  phone: z.string().min(8),
  customerName: z.string().min(2),
  address: AddressSchema,
  items: z.array(z.object({
    productId: z.string().uuid().optional(),
    variantId: z.string().uuid().nullable().optional(),
    giftSetId: z.string().uuid().optional(),
    quantity: z.number().int().min(1).max(20),
  })).min(1),
  couponCode: z.string().optional().nullable(),
  paymentMethod: z.enum(['razorpay', 'cod', 'upi', 'card', 'netbanking', 'wallet', 'stripe']),
  express: z.boolean().optional(),
  note: z.string().max(500).optional().nullable(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid order payload', issues: parsed.error.flatten() }, { status: 400 });
  }
  const body = parsed.data;

  const admin = createAdminClient();
  const userClient = createClient();
  const { data: { user } } = await userClient.auth.getUser();

  const { data: settingsRow } = await admin.from('site_settings').select('*').eq('id', true).single();
  const settings = settingsRow as SiteSettings;

  if (body.paymentMethod === 'cod' && !settings.cod_enabled) {
    return NextResponse.json({ error: 'Cash on delivery is currently unavailable' }, { status: 400 });
  }

  // ---- 1. Re-price everything from the database. Client prices are ignored. ----
  const productIds = body.items.filter((i) => i.productId).map((i) => i.productId!);
  const giftSetIds = body.items.filter((i) => i.giftSetId).map((i) => i.giftSetId!);

  const [{ data: products }, { data: variants }, { data: inventory }, { data: giftSets }, { data: images }] =
    await Promise.all([
      productIds.length
        ? admin.from('products').select('id,name,sku,price,sale_price,mrp,status,track_inventory').in('id', productIds)
        : Promise.resolve({ data: [] as any[] }),
      productIds.length
        ? admin.from('product_variants').select('id,product_id,name,sku,price,sale_price,mrp,is_active').in('product_id', productIds)
        : Promise.resolve({ data: [] as any[] }),
      productIds.length
        ? admin.from('inventory').select('product_id,variant_id,stock,reserved').in('product_id', productIds)
        : Promise.resolve({ data: [] as any[] }),
      giftSetIds.length
        ? admin.from('gift_sets').select('id,name,slug,bundle_price,original_price,stock,is_published,cover_image_url').in('id', giftSetIds)
        : Promise.resolve({ data: [] as any[] }),
      productIds.length
        ? admin.from('product_images').select('product_id,url,is_primary,sort_order').in('product_id', productIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);

  const lineItems: any[] = [];
  let subtotal = 0;
  let mrpTotal = 0;

  for (const item of body.items) {
    if (item.giftSetId) {
      const g = (giftSets ?? []).find((x) => x.id === item.giftSetId);
      if (!g || !g.is_published) return NextResponse.json({ error: 'A gift set in your bag is unavailable' }, { status: 409 });
      if (g.stock < item.quantity) return NextResponse.json({ error: `Only ${g.stock} of "${g.name}" left` }, { status: 409 });
      const unit = Number(g.bundle_price);
      subtotal += unit * item.quantity;
      mrpTotal += Number(g.original_price) * item.quantity;
      lineItems.push({
        gift_set_id: g.id, name: g.name, sku: null, image_url: g.cover_image_url,
        unit_price: unit, mrp: g.original_price, quantity: item.quantity, line_total: unit * item.quantity,
      });
      continue;
    }

    const p = (products ?? []).find((x) => x.id === item.productId);
    if (!p || p.status !== 'published') return NextResponse.json({ error: 'A product in your bag is no longer available' }, { status: 409 });

    const v = item.variantId ? (variants ?? []).find((x) => x.id === item.variantId) : null;
    if (item.variantId && (!v || !v.is_active)) return NextResponse.json({ error: 'A selected option is unavailable' }, { status: 409 });

    const unit = Number(v?.sale_price ?? v?.price ?? (p.sale_price && p.sale_price < p.price ? p.sale_price : p.price));
    const mrp = Number(v?.mrp ?? p.mrp);

    if (p.track_inventory) {
      const inv = (inventory ?? []).find(
        (r) => r.product_id === p.id && (r.variant_id ?? null) === (item.variantId ?? null)
      );
      const available = Math.max((inv?.stock ?? 0) - (inv?.reserved ?? 0), 0);
      if (available < item.quantity) {
        return NextResponse.json({ error: `Only ${available} of "${p.name}" left in stock` }, { status: 409 });
      }
    }

    const img = (images ?? [])
      .filter((i) => i.product_id === p.id)
      .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)[0];

    subtotal += unit * item.quantity;
    mrpTotal += mrp * item.quantity;
    lineItems.push({
      product_id: p.id, variant_id: item.variantId ?? null,
      name: p.name, variant_name: v?.name ?? null, sku: v?.sku ?? p.sku,
      image_url: img?.url ?? null,
      unit_price: unit, mrp, quantity: item.quantity, line_total: unit * item.quantity,
    });
  }

  // ---- 2. Coupon — revalidated server-side. ----
  let discount = 0;
  let couponId: string | null = null;
  let couponCode: string | null = null;
  if (body.couponCode) {
    const { data: res } = await admin.rpc('validate_coupon', {
      p_code: body.couponCode, p_subtotal: subtotal, p_email: body.email,
    });
    if (res?.valid) { discount = Number(res.discount); couponId = res.coupon_id; couponCode = res.code; }
  }

  const isCod = body.paymentMethod === 'cod';
  const totals = computeTotals(subtotal, mrpTotal, settings, { discount, cod: isCod, express: body.express });

  if (isCod && settings.cod_max_order_value && totals.total > settings.cod_max_order_value) {
    return NextResponse.json({ error: `Cash on delivery is only available up to ₹${settings.cod_max_order_value}` }, { status: 400 });
  }

  // ---- 3. Persist the order. ----
  const { data: order, error: orderErr } = await admin.from('orders').insert({
    user_id: user?.id ?? null,
    email: body.email.toLowerCase(), phone: body.phone, customer_name: body.customerName,
    status: 'pending',
    payment_status: isCod ? 'cod_pending' : 'pending',
    payment_method: body.paymentMethod,
    subtotal, discount_amount: totals.discount,
    coupon_id: couponId, coupon_code: couponCode,
    shipping_fee: totals.shipping, cod_fee: totals.codFee, total: totals.total,
    shipping_address: body.address,
    shipping_method: body.express ? 'express' : 'standard',
    customer_note: body.note ?? null,
    estimated_delivery: new Date(Date.now() + (body.express ? 3 : 6) * 86400000).toISOString().slice(0, 10),
  }).select('id,order_number,total').single();

  if (orderErr || !order) {
    console.error('[orders] insert failed', orderErr);
    return NextResponse.json({ error: 'Could not place the order. Please try again.' }, { status: 500 });
  }

  const { error: itemsErr } = await admin.from('order_items')
    .insert(lineItems.map((l) => ({ ...l, order_id: order.id })));
  if (itemsErr) {
    await admin.from('orders').delete().eq('id', order.id);
    return NextResponse.json({ error: 'Could not save order items.' }, { status: 500 });
  }

  // ---- 4. Move stock + record the movement. ----
  for (const l of lineItems) {
    if (l.product_id) {
      await admin.rpc('adjust_stock', {
        p_product: l.product_id, p_variant: l.variant_id, p_delta: -l.quantity,
        p_reason: 'sale', p_note: `Order ${order.order_number}`, p_order: order.id,
      });
      await admin.rpc('increment_units_sold', { p_product: l.product_id, p_qty: l.quantity }).then(() => {}, () => {});
    }
    if (l.gift_set_id) {
      const g = (giftSets ?? []).find((x) => x.id === l.gift_set_id);
      if (g) await admin.from('gift_sets').update({ stock: Math.max(g.stock - l.quantity, 0) }).eq('id', g.id);
    }
  }

  if (couponId) {
    await admin.from('coupon_usage').insert({
      coupon_id: couponId, user_id: user?.id ?? null, order_id: order.id,
      email: body.email.toLowerCase(), discount_amount: totals.discount,
    });
    const { data: c } = await admin.from('coupons').select('used_count').eq('id', couponId).single();
    await admin.from('coupons').update({ used_count: (c?.used_count ?? 0) + 1 }).eq('id', couponId);
  }

  // ---- 5. Queue notifications (delivery handled by your provider). ----
  await admin.from('notifications').insert([
    { user_id: user?.id ?? null, channel: 'email', template: 'order_confirmed',
      payload: { order_number: order.order_number, email: body.email, total: totals.total } },
  ]);

  // COD orders are confirmed immediately; prepaid waits for payment verification.
  if (isCod) await admin.from('orders').update({ status: 'confirmed' }).eq('id', order.id);

  return NextResponse.json({
    ok: true,
    orderId: order.id,
    orderNumber: order.order_number,
    total: totals.total,
    totals,
  });
}
