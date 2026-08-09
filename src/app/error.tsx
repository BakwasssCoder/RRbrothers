'use client';
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="kicker mb-4">Error 500</span>
      <h1 className="text-3xl tracking-tight md:text-5xl">Something broke in the workshop.</h1>
      <p className="mt-3 max-w-md text-sm text-smoke">
        We logged it. Try again — and if it keeps happening, get in touch.
      </p>
      <button onClick={reset} className="btn-primary mt-8">Try Again</button>
    </div>
  );
}
