'use client';
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

const KEY = 'rr_wishlist_v1';

interface WishCtx {
  ids: string[];
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  remove: (id: string) => void;
  hydrated: boolean;
}
const Ctx = createContext<WishCtx | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setIds(JSON.parse(raw)); } catch {}
    setHydrated(true);

    const sb = createClient();
    if (!sb) return;
    sb.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id ?? null;
      setUserId(uid);
      if (!uid) return;
      const { data: rows } = await sb.from('wishlists').select('product_id').eq('user_id', uid);
      const remote = (rows ?? []).map((r) => r.product_id as string);
      // merge guest wishlist into the account
      const local: string[] = JSON.parse(localStorage.getItem(KEY) ?? '[]');
      const merged = Array.from(new Set([...remote, ...local]));
      const toInsert = local.filter((id) => !remote.includes(id));
      if (toInsert.length) {
        await sb.from('wishlists').insert(toInsert.map((product_id) => ({ user_id: uid, product_id })));
      }
      setIds(merged);
    });
  }, []);

  useEffect(() => { if (hydrated) localStorage.setItem(KEY, JSON.stringify(ids)); }, [ids, hydrated]);

  const toggle = useCallback((id: string) => {
    setIds((prev) => {
      const on = prev.includes(id);
      const next = on ? prev.filter((x) => x !== id) : [...prev, id];
      const sb = createClient();
      if (userId && sb) {
        if (on) sb.from('wishlists').delete().eq('user_id', userId).eq('product_id', id).then(() => {});
        else sb.from('wishlists').insert({ user_id: userId, product_id: id }).then(() => {});
      }
      return next;
    });
  }, [userId]);

  const remove = useCallback((id: string) => setIds((p) => p.filter((x) => x !== id)), []);

  const value = useMemo(() => ({ ids, has: (id: string) => ids.includes(id), toggle, remove, hydrated }), [ids, toggle, remove, hydrated]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWishlist() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useWishlist must be used inside <WishlistProvider>');
  return c;
}
