'use server';
import { revalidatePath } from 'next/cache';
import { getAdmin } from './guard';
import { slugify } from '@/lib/utils';

export interface ActionResult { ok: boolean; error?: string; id?: string }

const ALLOWED_TABLES = new Set([
  'products', 'product_images', 'product_variants', 'categories', 'category_attributes',
  'collections', 'collection_products', 'brands', 'banners', 'homepage_sections',
  'coupons', 'gift_sets', 'gift_set_items', 'reviews', 'returns', 'media',
  'site_settings', 'orders', 'inventory', 'profiles',
]);

async function audit(db: any, adminId: string, action: string, entity: string, entityId?: string, meta?: any) {
  await db.from('admin_actions').insert({ admin_id: adminId, action, entity, entity_id: entityId ?? null, meta: meta ?? null });
}

export async function upsertRow(table: string, values: Record<string, any>, id?: string): Promise<ActionResult> {
  if (!ALLOWED_TABLES.has(table)) return { ok: false, error: 'Unknown table' };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };

  const payload = { ...values };
  if (payload.name && !payload.slug && 'slug' in payload === false && table !== 'orders') {
    // no-op: slug only auto-filled when the caller passes an empty slug
  }
  if ('slug' in payload && !payload.slug && payload.name) payload.slug = slugify(payload.name);

  const q = id
    ? admin.db.from(table).update(payload).eq('id', id).select('id').single()
    : admin.db.from(table).insert(payload).select('id').single();

  const { data, error } = await q;
  if (error) return { ok: false, error: error.message };

  await audit(admin.db, admin.user.id, id ? 'update' : 'create', table, data?.id);
  revalidatePath('/admin', 'layout');
  revalidatePath('/', 'layout');
  return { ok: true, id: data?.id };
}

export async function deleteRow(table: string, id: string): Promise<ActionResult> {
  if (!ALLOWED_TABLES.has(table)) return { ok: false, error: 'Unknown table' };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  const { error } = await admin.db.from(table).delete().eq('id', id);
  if (error) return { ok: false, error: error.message };
  await audit(admin.db, admin.user.id, 'delete', table, id);
  revalidatePath('/admin', 'layout');
  revalidatePath('/', 'layout');
  return { ok: true };
}

// ---------------------------------------------------------------- products --
export async function saveProduct(input: {
  id?: string;
  product: Record<string, any>;
  images: { url: string; alt?: string | null; sort_order: number; is_primary: boolean }[];
  variants: { id?: string; name: string; option_type: string; option_value: string; sku?: string | null; price?: number | null; mrp?: number | null; sale_price?: number | null; sort_order: number; is_active: boolean; stock?: number }[];
  stock?: number;
}): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  const db = admin.db;

  const p = { ...input.product };
  if (!p.slug) p.slug = slugify(p.name ?? '');
  if (p.status === 'published' && !p.published_at) p.published_at = new Date().toISOString();

  const { data: saved, error } = input.id
    ? await db.from('products').update(p).eq('id', input.id).select('id').single()
    : await db.from('products').insert(p).select('id').single();
  if (error || !saved) return { ok: false, error: error?.message ?? 'Save failed' };

  const productId = saved.id;

  // images — replace wholesale, they are cheap
  await db.from('product_images').delete().eq('product_id', productId);
  if (input.images.length) {
    await db.from('product_images').insert(input.images.map((im) => ({ ...im, product_id: productId })));
  }

  // variants — keep ids where possible so inventory survives
  const { data: existing } = await db.from('product_variants').select('id').eq('product_id', productId);
  const keepIds = input.variants.filter((v) => v.id).map((v) => v.id);
  const toDelete = (existing ?? []).filter((e) => !keepIds.includes(e.id)).map((e) => e.id);
  if (toDelete.length) await db.from('product_variants').delete().in('id', toDelete);

  for (const v of input.variants) {
    const row = {
      product_id: productId, name: v.name, option_type: v.option_type, option_value: v.option_value || v.name,
      sku: v.sku || null, price: v.price ?? null, mrp: v.mrp ?? null, sale_price: v.sale_price ?? null,
      sort_order: v.sort_order, is_active: v.is_active,
    };
    const { data: sv } = v.id
      ? await db.from('product_variants').update(row).eq('id', v.id).select('id').single()
      : await db.from('product_variants').insert(row).select('id').single();
    if (sv && v.stock != null) {
      await db.from('inventory').upsert(
        { product_id: productId, variant_id: sv.id, stock: v.stock },
        { onConflict: 'product_id,variant_id' }
      );
    }
  }

  if (!input.variants.length && input.stock != null) {
    const { data: inv } = await db.from('inventory').select('id').eq('product_id', productId).is('variant_id', null).maybeSingle();
    if (inv) await db.from('inventory').update({ stock: input.stock }).eq('id', inv.id);
    else await db.from('inventory').insert({ product_id: productId, variant_id: null, stock: input.stock });
  }

  await audit(db, admin.user.id, input.id ? 'update' : 'create', 'products', productId);
  revalidatePath('/admin/products');
  revalidatePath('/', 'layout');
  return { ok: true, id: productId };
}

export async function duplicateProduct(id: string): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  const db = admin.db;

  const { data: src } = await db.from('products').select('*').eq('id', id).single();
  if (!src) return { ok: false, error: 'Product not found' };

  const { id: _i, created_at: _c, updated_at: _u, search_tsv: _s, ...rest } = src as any;
  const copy = {
    ...rest,
    name: `${src.name} (Copy)`,
    slug: `${src.slug}-copy-${Date.now().toString(36)}`,
    sku: src.sku ? `${src.sku}-C${Date.now().toString(36).slice(-4)}` : null,
    status: 'draft', units_sold: 0, rating_avg: 0, rating_count: 0, view_count: 0,
  };
  const { data: created, error } = await db.from('products').insert(copy).select('id').single();
  if (error || !created) return { ok: false, error: error?.message ?? 'Copy failed' };

  const { data: imgs } = await db.from('product_images').select('url,alt,sort_order,is_primary').eq('product_id', id);
  if (imgs?.length) await db.from('product_images').insert(imgs.map((i) => ({ ...i, product_id: created.id })));

  revalidatePath('/admin/products');
  return { ok: true, id: created.id };
}

// --------------------------------------------------------------- inventory --
export async function adjustStock(productId: string, variantId: string | null, delta: number, reason: string, note?: string): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  const { error } = await admin.db.rpc('adjust_stock', {
    p_product: productId, p_variant: variantId, p_delta: delta,
    p_reason: reason, p_note: note ?? null, p_order: null,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/inventory');
  revalidatePath('/', 'layout');
  return { ok: true };
}

// ------------------------------------------------------------------ orders --
export async function updateOrder(id: string, patch: Record<string, any>): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  const { error } = await admin.db.from('orders').update(patch).eq('id', id);
  if (error) return { ok: false, error: error.message };

  if (patch.status && ['shipped', 'delivered', 'cancelled'].includes(patch.status)) {
    await admin.db.from('notifications').insert({
      channel: 'email', template: `order_${patch.status}`, payload: { order_id: id },
    });
  }
  await audit(admin.db, admin.user.id, 'update', 'orders', id, patch);
  revalidatePath('/admin/orders');
  return { ok: true };
}

/** Restock an order's items when it is cancelled or returned. */
export async function restockOrder(orderId: string): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  const { data: items } = await admin.db.from('order_items').select('product_id,variant_id,quantity').eq('order_id', orderId);
  for (const it of items ?? []) {
    if (!it.product_id) continue;
    await admin.db.rpc('adjust_stock', {
      p_product: it.product_id, p_variant: it.variant_id, p_delta: it.quantity,
      p_reason: 'cancellation', p_note: 'Order cancelled/returned', p_order: orderId,
    });
  }
  revalidatePath('/admin/orders');
  return { ok: true };
}

// -------------------------------------------------------------- CMS/other ---
export async function reorderHomepage(order: { id: string; sort_order: number }[]): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  for (const s of order) await admin.db.from('homepage_sections').update({ sort_order: s.sort_order }).eq('id', s.id);
  revalidatePath('/'); revalidatePath('/admin/homepage');
  return { ok: true };
}

export async function setReviewStatus(id: string, status: 'approved' | 'rejected' | 'pending', featured?: boolean): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  const patch: Record<string, any> = { status };
  if (featured != null) patch.is_featured = featured;
  const { error } = await admin.db.from('reviews').update(patch).eq('id', id);
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/reviews'); revalidatePath('/', 'layout');
  return { ok: true };
}

export async function setReturnStatus(id: string, status: string, refundAmount?: number, note?: string): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  const patch: Record<string, any> = { status };
  if (refundAmount != null) patch.refund_amount = refundAmount;
  if (note) patch.admin_note = note;
  const { error } = await admin.db.from('returns').update(patch).eq('id', id);
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/returns');
  return { ok: true };
}

export async function saveSettings(values: Record<string, any>): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  const { error } = await admin.db.from('site_settings').update(values).eq('id', true);
  if (error) return { ok: false, error: error.message };
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function setCollectionProducts(collectionId: string, productIds: string[]): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  await admin.db.from('collection_products').delete().eq('collection_id', collectionId);
  if (productIds.length) {
    await admin.db.from('collection_products').insert(
      productIds.map((product_id, i) => ({ collection_id: collectionId, product_id, sort_order: i }))
    );
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function setGiftSetItems(giftSetId: string, items: { product_id: string; quantity: number }[]): Promise<ActionResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: 'Not authorised' };
  await admin.db.from('gift_set_items').delete().eq('gift_set_id', giftSetId);
  if (items.length) {
    await admin.db.from('gift_set_items').insert(items.map((i) => ({ ...i, gift_set_id: giftSetId })));
  }
  revalidatePath('/gifting');
  return { ok: true };
}
