// Unregister (context/details/1055): POST /auth/unregister, then forget everything this phone
// keeps, so it starts again like a new phone at the server-config scan. Returns an outcome for
// the screen; it never throws. Nothing is forgotten unless the server has let the phone go.
import { setCloudflareAccess } from '@/api/apiHeaders';
import { unregisterDevice } from '@/api/auth';
import { ApiError, CloudflareRefusedError, detailText } from '@/api/client';
import { resetServerConfigDone } from '@/lib/serverConfig';
import { clearCloudflareAccess, clearDevice } from '@/lib/storage';
import { getSession } from '@/state/session';

export type UnregisterOutcome =
  /** The server let the phone go (200, or 403 already revoked) and the phone forgot it. */
  | { kind: 'done' }
  /** 409: files to or from this phone are still waiting. Nothing changed. */
  | { kind: 'filesWaiting' }
  /** No usable answer (network, timeout, 5xx, no server URL). Nothing changed. */
  | { kind: 'unreachable' }
  /** Any other refusal (401, 422, Cloudflare). Nothing changed. */
  | { kind: 'rejected'; status: number; detail?: string };

export async function unregisterPhone(): Promise<UnregisterOutcome> {
  try {
    await unregisterDevice();
  } catch (error) {
    if (!isAlreadyRevoked(error)) return failureOf(error);
  }
  await forgetEverything();
  return { kind: 'done' };
}

/**
 * Forget the device (device_id, names, private key), the Cloudflare values (stored and in the
 * API client's memory), the session and the "server config done" flag. A storage failure doesn't
 * stop the rest: the server has already let the phone go, so clear as much as possible.
 */
async function forgetEverything(): Promise<void> {
  await Promise.allSettled([clearDevice(), clearCloudflareAccess()]);
  setCloudflareAccess(null);
  getSession().reset();
  resetServerConfigDone();
}

/** The server's own 403 (revoked). A Cloudflare refusal is also a 403, but isn't the server's. */
function isAlreadyRevoked(error: unknown): boolean {
  return error instanceof ApiError && !(error instanceof CloudflareRefusedError) && error.status === 403;
}

function failureOf(error: unknown): UnregisterOutcome {
  if (!(error instanceof ApiError) || error.status >= 500) return { kind: 'unreachable' };
  if (error.status === 409) return { kind: 'filesWaiting' };
  const detail = detailText(error.detail);
  return detail === undefined ? { kind: 'rejected', status: error.status } : { kind: 'rejected', status: error.status, detail };
}
