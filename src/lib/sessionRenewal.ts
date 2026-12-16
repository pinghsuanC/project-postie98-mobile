// Logging in again after a 401 (context/details/1010): the renewer api/client.ts calls when a
// protected request finds the 24 h session over. The same challenge → sign → verify as start-up,
// with the stored device and key; no /auth/me, since the repeated request checks the new token.
// On failure it only reports it: api/client.ts clears the token and marks the session lost.
import { logIn } from '@/lib/login';
import { getDevice, getPrivateKey } from '@/lib/storage';
import { getSession } from '@/state/session';

/** Log in again and keep the new token (memory only). Resolves false on any failure; never throws. */
export async function renewSession(): Promise<boolean> {
  try {
    const [device, privateKey] = await Promise.all([getDevice(), getPrivateKey()]);
    if (!device || !privateKey) return false;
    getSession().setToken(await logIn(device.deviceId, privateKey));
    return true;
  } catch {
    return false;
  }
}
