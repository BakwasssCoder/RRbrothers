'use client';
import Link from 'next/link';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="kicker mb-4">Error</span>
      <h1 className="text-3xl tracking-tight md:text-5xl">Something broke in the workshop.</h1>
      <p className="mt-3 max-w-md text-sm text-smoke">
        We logged it. Try again — and if it keeps happening, get in touch.
      </p>
      {error.digest && (
        <code className="mt-4 font-mono text-[10px] uppercase tracking-wideish text-smoke">Reference: {error.digest}</code>
      )}
      <div className="mt-8 flex gap-3">
        <button onClick={reset} className="btn-primary">Try Again</button>
        <Link href="/" className="btn-ghost">Back to the Store</Link>
      </div>
    </div>
  );
}
