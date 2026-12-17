// The one way every flow sorts a failed server call (context/details/1100, 2026-12-16): no usable
// answer, Cloudflare Access turning the phone away, or the server's own status. Each flow then
// decides what the server's statuses mean for it (start-up, Register, Unregister, Rename, Home).
import { ApiError, CloudflareRefusedError, detailText } from '@/api/client';

export type ServerFailure =
  /** No usable answer: network, timeout, 5xx, no server URL, storage. Trying again may help. */
  | { kind: 'unreachable' }
  /** Cloudflare Access turned the phone away before the server saw the request (1100). */
  | { kind: 'cloudflare' }
  /** The server's own answer: a 4xx (or a 2xx without the envelope), with its detail as text. */
  | { kind: 'status'; status: number; detail?: string };

/** Sort any error a server call threw. Never throws. */
export function classifyError(error: unknown): ServerFailure {
  if (error instanceof CloudflareRefusedError) return { kind: 'cloudflare' };
  if (!(error instanceof ApiError) || error.status >= 500) return { kind: 'unreachable' };
  const detail = detailText(error.detail);
  return detail === undefined ? { kind: 'status', status: error.status } : { kind: 'status', status: error.status, detail };
}
