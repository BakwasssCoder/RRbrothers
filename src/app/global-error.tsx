'use client';

/**
 * Catches errors thrown outside the normal error boundary (including root
 * layout crashes). Ships its own <html> because the layout may not have
 * rendered.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#0B0B0C', color: '#F5F1E8', fontFamily: 'system-ui, sans-serif' }}>
        <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
          <p style={{ fontSize: 11, letterSpacing: '0.3em', textTransform: 'uppercase', color: '#C9A227', margin: 0 }}>
            RR · Brothers
          </p>
          <h1 style={{ fontSize: 32, textTransform: 'uppercase', letterSpacing: '-0.01em', margin: '16px 0 8px' }}>
            Something broke in the workshop.
          </h1>
          <p style={{ color: '#8A8A93', maxWidth: 420, fontSize: 14, lineHeight: 1.6 }}>
            We hit an unexpected error. Try again — if it keeps happening, the details below help us fix it.
          </p>
          {error.digest && (
            <code style={{ marginTop: 16, fontSize: 11, color: '#8A8A93' }}>Reference: {error.digest}</code>
          )}
          <button onClick={reset}
            style={{ marginTop: 32, padding: '14px 28px', background: '#C9A227', color: '#0B0B0C', border: 'none', cursor: 'pointer', fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.16em' }}>
            Try Again
          </button>
          <a href="/" style={{ marginTop: 12, color: '#8A8A93', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.16em' }}>
            Back to the store
          </a>
        </main>
      </body>
    </html>
  );
}
