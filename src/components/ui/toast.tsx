'use client';
import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

type Toast = { id: number; msg: string; kind: 'ok' | 'error' };
const Ctx = createContext<{ push: (msg: string, kind?: 'ok' | 'error') => void } | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((p) => [...p, { id, msg, kind }]);
    setTimeout(() => setItems((p) => p.filter((t) => t.id !== id)), 3800);
  }, []);
  return (
    <Ctx.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed bottom-24 right-4 z-[200] flex flex-col gap-2 md:bottom-6" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id}
            className={`pointer-events-auto flex max-w-sm items-start gap-3 border-2 px-4 py-3 shadow-panel animate-fade-up ${
              t.kind === 'ok' ? 'border-bone bg-ink-800 text-bone' : 'border-oxblood bg-oxblood text-bone'}`}>
            {t.kind === 'ok' ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-brass" />
                             : <AlertTriangle size={16} className="mt-0.5 shrink-0" />}
            <p className="font-mono text-[11px] uppercase tracking-wideish">{t.msg}</p>
            <button onClick={() => setItems((p) => p.filter((x) => x.id !== t.id))} aria-label="Dismiss" className="ml-auto opacity-60 hover:opacity-100">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const c = useContext(Ctx);
  return c ?? { push: () => {} };
}
