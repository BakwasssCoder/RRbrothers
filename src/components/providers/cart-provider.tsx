'use client';
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import type { CartLine } from '@/lib/types';

const KEY = 'rr_cart_v1';

interface CartCtx {
  lines: CartLine[];
  count: number;
  subtotal: number;
  mrpTotal: number;
  isOpen: boolean;
  lastAdded: CartLine | null;
  openCart: () => void;
  closeCart: () => void;
  add: (line: Omit<CartLine, 'key'>) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  hydrated: boolean;
}

const Ctx = createContext<CartCtx | null>(null);

const lineKey = (l: Partial<CartLine>) =>
  l.giftSetId ? `g:${l.giftSetId}` : `p:${l.productId}:${l.variantId ?? '-'}`;

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [isOpen, setOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartLine | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch { /* ignore */ }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  const add = useCallback((line: Omit<CartLine, 'key'>) => {
    const key = lineKey(line);
    const full: CartLine = { ...line, key };
    setLines((prev) => {
      const i = prev.findIndex((l) => l.key === key);
      if (i === -1) return [...prev, full];
      const next = [...prev];
      const max = line.maxStock ?? 99;
      next[i] = { ...next[i], quantity: Math.min(next[i].quantity + line.quantity, max) };
      return next;
    });
    setLastAdded(full);
    setOpen(true);
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setLines((prev) =>
      qty <= 0 ? prev.filter((l) => l.key !== key)
               : prev.map((l) => (l.key === key ? { ...l, quantity: Math.min(qty, l.maxStock ?? 99) } : l))
    );
  }, []);

  const remove = useCallback((key: string) => setLines((p) => p.filter((l) => l.key !== key)), []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartCtx>(() => ({
    lines,
    count: lines.reduce((s, l) => s + l.quantity, 0),
    subtotal: lines.reduce((s, l) => s + l.price * l.quantity, 0),
    mrpTotal: lines.reduce((s, l) => s + (l.mrp ?? l.price) * l.quantity, 0),
    isOpen, lastAdded,
    openCart: () => setOpen(true),
    closeCart: () => setOpen(false),
    add, setQty, remove, clear, hydrated,
  }), [lines, isOpen, lastAdded, add, setQty, remove, clear, hydrated]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart must be used inside <CartProvider>');
  return c;
}
