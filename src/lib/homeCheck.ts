// The connection check of Home (context/details/1060), also run by Upload, Server status and
// Properties (1090, 1070, 1110): `GET /auth/me` confirms the session and that
// the server answers, then the paired device decides the look. Returns a result; never throws.
import { getMe } from '@/api/auth';
import { getPairedDevice } from '@/api/devices';
import { classifyError } from '@/lib/serverError';
import { getSession } from '@/state/session';

/**
 * `refused`: Cloudflare Access turned the phone away (1100). Only a new scan at the next launch
 * fixes the phone's side; Retry helps only if the server's side was fixed meanwhile.
 */
export type ConnectionResult = 'paired' | 'unpaired' | 'serverError' | 'refused';

/** Run the check once. Retry calls it again. */
export async function checkConnection(): Promise<ConnectionResult> {
  try {
    await getMe();
    const pc = await getPairedDevice();
    getSession().setPairedWith(pc ? { pcName: pc.name, deviceId: pc.device_id } : null);
    return pc ? 'paired' : 'unpaired';
  } catch (error) {
    // Cloudflare's refusal has its own look. Unreachable, 5xx, a 403, or a 401 that logging in
    // again couldn't fix (api/client.ts, 1010): all show "Can't reach" with Retry.
    return classifyError(error).kind === 'cloudflare' ? 'refused' : 'serverError';
  }
}
