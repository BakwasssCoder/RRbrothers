import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const Body = z.object({
  code: z.string().min(1).max(40),
  subtotal: z.number().nonnegative(),
  email: z.string().email().optional(),
});

/** Coupon validation is server-side only. The client never decides the discount. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ valid: false, error: 'Invalid request' }, { status: 400 });

  const { code, subtotal, email } = parsed.data;
  const sb = createClient();
  const { data, error } = await sb.rpc('validate_coupon', {
    p_code: code, p_subtotal: subtotal, p_email: email ?? null,
  });

  if (error) return NextResponse.json({ valid: false, error: 'Could not validate coupon' }, { status: 500 });
  return NextResponse.json(data);
}
