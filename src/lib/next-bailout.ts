/**
 * Next signals "this route must render dynamically" by throwing a special
 * error (DynamicServerError, digest DYNAMIC_SERVER_USAGE). Swallowing it in a
 * catch block silently breaks rendering, so any defensive try/catch around a
 * data fetch must re-throw it first.
 */
export function rethrowIfNextBailout(e: unknown): void {
  const err = e as { digest?: string; message?: string } | null;
  if (!err) return;
  const digest = typeof err.digest === 'string' ? err.digest : '';
  if (digest.startsWith('DYNAMIC_SERVER_USAGE') || digest === 'NEXT_REDIRECT' || digest === 'NEXT_NOT_FOUND') {
    throw e;
  }
  if (typeof err.message === 'string' && err.message.includes('Dynamic server usage')) throw e;
}
