import { getMe, registerDevice, requestChallenge, unregisterDevice, verifyChallenge } from '@/api/auth';
import { ApiError, setSessionRenewer } from '@/api/client';
import { getSession } from '@/state/session';

jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  apiBaseUrl: () => 'http://server.test:8000',
}));

const fetchMock = jest.fn();
globalThis.fetch = fetchMock as unknown as typeof fetch;

function respond(status: number, body: unknown) {
  fetchMock.mockResolvedValueOnce({ ok: status >= 200 && status < 300, status, json: async () => body });
}

function sent(): { url: string; body: unknown; headers: Record<string, string> } {
  const [url, init] = fetchMock.mock.calls.at(-1)!;
  return { url, body: JSON.parse(init.body), headers: init.headers };
}

beforeEach(() => {
  fetchMock.mockReset();
  getSession().reset();
  // A token in the session must still never reach the auth routes.
  getSession().setToken('secret-token');
});

describe('requestChallenge', () => {
  it('posts { device_id } and returns the challenge', async () => {
    respond(200, { message: 'Challenge generated.', data: { challenge: 'Y2hhbGxlbmdl' } });
    expect(await requestChallenge('dev-1')).toBe('Y2hhbGxlbmdl');
    const { url, body, headers } = sent();
    expect(url).toBe('http://server.test:8000/auth/challenge');
    expect(body).toEqual({ device_id: 'dev-1' });
    expect(headers.Authorization).toBeUndefined();
  });

  it.each([404, 403, 422])('throws ApiError on %i', async (status) => {
    respond(status, { detail: 'x' });
    await expect(requestChallenge('dev-1')).rejects.toMatchObject({ status });
  });
});

describe('verifyChallenge', () => {
  it('posts { device_id, challenge, signature, fingerprint } and returns the token', async () => {
    respond(200, { message: 'Challenge verified.', data: { token: 'new-token' } });
    expect(await verifyChallenge('dev-1', 'Y2hhbGxlbmdl', 'c2ln', 'f'.repeat(64))).toBe('new-token');
    const { url, body, headers } = sent();
    expect(url).toBe('http://server.test:8000/auth/verify-challenge');
    expect(body).toEqual({ device_id: 'dev-1', challenge: 'Y2hhbGxlbmdl', signature: 'c2ln', fingerprint: 'f'.repeat(64) });
    expect(headers.Authorization).toBeUndefined();
  });

  it.each([401, 403, 404, 422])('throws ApiError on %i', async (status) => {
    respond(status, { detail: 'x' });
    const error = await verifyChallenge('dev-1', 'c', 's', 'f'.repeat(64)).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status });
  });
});

describe('registerDevice', () => {
  const input = { name: 'Pixel', publicKey: '-----BEGIN PUBLIC KEY-----\nAAA\n-----END PUBLIC KEY-----\n', fingerprint: 'f'.repeat(64) };

  it('posts the snake_case body with platform "android" and returns device_id', async () => {
    respond(201, { message: 'Registered device', data: { device_id: 'dev-9' } });
    expect(await registerDevice(input)).toBe('dev-9');
    const { url, body, headers } = sent();
    expect(url).toBe('http://server.test:8000/auth/register');
    expect(body).toEqual({
      name: 'Pixel',
      platform: 'android',
      public_key: input.publicKey,
      fingerprint: input.fingerprint,
    });
    expect(headers.Authorization).toBeUndefined();
  });

  it.each([400, 409, 422])('throws ApiError on %i', async (status) => {
    respond(status, { detail: 'x' });
    await expect(registerDevice(input)).rejects.toMatchObject({ status });
  });
});

describe('getMe', () => {
  it('sends GET /auth/me with the session token and returns data', async () => {
    const me = { device_id: 'dev-1', name: 'Pixel', platform: 'android' };
    respond(200, { message: 'ok', data: me });
    expect(await getMe()).toEqual(me);
    const [url, init] = fetchMock.mock.calls.at(-1)!;
    expect(url).toBe('http://server.test:8000/auth/me');
    expect(init.method).toBe('GET');
    expect(init.headers.Authorization).toBe('Bearer secret-token');
  });

  it.each([401, 403, 422])('throws ApiError on %i', async (status) => {
    respond(status, { detail: 'x' });
    await expect(getMe()).rejects.toMatchObject({ status });
  });
});

describe('getMe and logging in again (1010)', () => {
  const renew = jest.fn(async () => true);
  beforeEach(() => {
    renew.mockClear();
    setSessionRenewer(renew);
  });
  afterEach(() => setSessionRenewer(null));

  it('by default a 401 logs in again', async () => {
    respond(401, { detail: 'Invalid or expired session' });
    respond(200, { message: 'ok', data: { device_id: 'dev-1', name: 'Pixel', platform: 'android' } });
    await getMe();
    expect(renew).toHaveBeenCalledTimes(1);
  });

  it('with { renew: false } a 401 is passed on without logging in again', async () => {
    respond(401, { detail: 'Invalid or expired session' });
    await expect(getMe({ renew: false })).rejects.toMatchObject({ status: 401 });
    expect(renew).not.toHaveBeenCalled();
    expect(getSession().sessionLost).toBe(false);
  });
});

describe('unregisterDevice', () => {
  it('sends POST /auth/unregister with the session token and no body, and returns device_id', async () => {
    respond(200, { message: 'Device unregistered.', data: { device_id: 'dev-1' } });
    expect(await unregisterDevice()).toBe('dev-1');
    const [url, init] = fetchMock.mock.calls.at(-1)!;
    expect(url).toBe('http://server.test:8000/auth/unregister');
    expect(init.method).toBe('POST');
    expect(init.body).toBeUndefined();
    expect(init.headers.Authorization).toBe('Bearer secret-token');
  });

  it.each([401, 403, 409, 422])('throws ApiError on %i', async (status) => {
    respond(status, { detail: 'x' });
    const error = await unregisterDevice().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status, detail: 'x' });
  });
});
