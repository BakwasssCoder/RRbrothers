import type { SiteSettings } from '@/lib/types';

export interface Totals {
  subtotal: number; discount: number; shipping: number; codFee: number; total: number; savings: number;
}

/** Single source of truth for order maths — used by the cart, checkout and the API. */
export function computeTotals(
  subtotal: number, mrpTotal: number, settings: SiteSettings,
  opts: { discount?: number; cod?: boolean; express?: boolean } = {}
): Totals {
  const discount = Math.min(opts.discount ?? 0, subtotal);
  const afterDiscount = subtotal - discount;
  const shipping =
    subtotal === 0 ? 0
    : opts.express ? settings.express_shipping_fee
    : afterDiscount >= settings.free_shipping_threshold ? 0
    : settings.shipping_fee;
  const codFee = opts.cod ? settings.cod_fee : 0;
  return {
    subtotal, discount, shipping, codFee,
    total: Math.max(afterDiscount + shipping + codFee, 0),
    savings: Math.max(mrpTotal - subtotal, 0) + discount,
  };
}
