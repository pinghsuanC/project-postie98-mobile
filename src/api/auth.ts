// Auth routes (the server repo's API.md). Only /auth/me and /auth/unregister need the session token.
import { request } from '@/api/client';
import type {
  ChallengeData,
  ChallengeRequest,
  MeData,
  RegisterData,
  RegisterRequest,
  UnregisterData,
  VerifyChallengeData,
  VerifyChallengeRequest,
} from '@/api/types';
import { API_PATHS, DEVICE_PLATFORM } from '@/constants/config';

/** `POST /auth/challenge`. 404 = the server forgot this device (re-register once). */
export async function requestChallenge(deviceId: string): Promise<string> {
  const body: ChallengeRequest = { device_id: deviceId };
  const data = await request<ChallengeData>(API_PATHS.challenge, { method: 'POST', body });
  return data.challenge;
}

/**
 * `POST /auth/verify-challenge`. `fingerprint` is the same value sent to `/auth/register`.
 * Returns the session token: keep it in memory only.
 */
export async function verifyChallenge(
  deviceId: string,
  challenge: string,
  signature: string,
  fingerprint: string,
): Promise<string> {
  const body: VerifyChallengeRequest = { device_id: deviceId, challenge, signature, fingerprint };
  const data = await request<VerifyChallengeData>(API_PATHS.verifyChallenge, { method: 'POST', body });
  return data.token;
}

export type RegisterInput = { name: string; publicKey: string; fingerprint: string };

/** `POST /auth/register`. Returns the new device_id. */
export async function registerDevice({ name, publicKey, fingerprint }: RegisterInput): Promise<string> {
  const body: RegisterRequest = {
    name,
    platform: DEVICE_PLATFORM,
    public_key: publicKey,
    fingerprint,
  };
  const data = await request<RegisterData>(API_PATHS.register, { method: 'POST', body });
  return data.device_id;
}

/**
 * `GET /auth/me` (protected): checks the session token and returns this device. `renew: false`
 * passes a 401 on without logging in again (for a token just issued, 1010).
 */
export async function getMe({ renew = true }: { renew?: boolean } = {}): Promise<MeData> {
  return request<MeData>(API_PATHS.me, { auth: true, renew });
}

/**
 * `POST /auth/unregister` (protected, no body): the server revokes this device, its sessions
 * and pairings (1055). Returns the device_id. 409 = files still waiting; 403 = already revoked.
 */
export async function unregisterDevice(): Promise<string> {
  const data = await request<UnregisterData>(API_PATHS.unregister, { method: 'POST', auth: true });
  return data.device_id;
}
