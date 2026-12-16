// Unregister (context/details/1055), through the real storage, API client and session. Only the
// edges are mocked: expo-secure-store and fetch.
import * as SecureStore from 'expo-secure-store';

import { setCloudflareAccess, withApiHeaders } from '@/api/apiHeaders';
import { STORAGE_KEYS } from '@/constants/config';
import { isServerConfigDone, markServerConfigDone, resetServerConfigDone } from '@/lib/serverConfig';
import { getCloudflareAccess, getDevice, getPrivateKey } from '@/lib/storage';
import { unregisterPhone } from '@/lib/unregister';
import { getSession } from '@/state/session';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    __store: store,
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});
jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  apiBaseUrl: jest.fn(() => 'http://server.test:8000'),
}));

const store = (SecureStore as unknown as { __store: Map<string, string> }).__store;
const fetchMock = jest.fn();
globalThis.fetch = fetchMock as unknown as typeof fetch;
const ACCESS = { clientId: 'cf-id', accessKey: 'cf-key' };
const API_URL = 'http://server.test:8000/auth/me';

function respond(status: number, body: unknown) {
  fetchMock.mockResolvedValueOnce({ ok: status >= 200 && status < 300, status, json: async () => body });
}

/** A registered, logged-in phone behind Cloudflare Access, with the config done this launch. */
beforeEach(() => {
  fetchMock.mockReset();
  store.clear();
  store.set(STORAGE_KEYS.deviceId, 'dev-1');
  store.set(STORAGE_KEYS.userName, 'friend');
  store.set(STORAGE_KEYS.deviceName, 'Pixel');
  store.set(STORAGE_KEYS.privateKey, 'ab'.repeat(32));
  store.set(STORAGE_KEYS.cloudflareClientId, ACCESS.clientId);
  store.set(STORAGE_KEYS.cloudflareAccessKey, ACCESS.accessKey);
  setCloudflareAccess(ACCESS);
  getSession().reset();
  getSession().setIdentity({ deviceId: 'dev-1', userName: 'friend', deviceName: 'Pixel' });
  getSession().setToken('secret-token');
  getSession().setPairedWith({ pcName: 'DESKTOP-01', deviceId: 'pc-1' });
  markServerConfigDone();
});

afterEach(() => {
  setCloudflareAccess(null);
  resetServerConfigDone();
});

async function expectEverythingForgotten() {
  expect(await getDevice()).toBeNull();
  expect(await getPrivateKey()).toBeNull();
  expect(store.has(STORAGE_KEYS.userName)).toBe(false);
  expect(store.has(STORAGE_KEYS.deviceName)).toBe(false);
  expect(await getCloudflareAccess()).toBeNull();
  // The API client's in-memory copy is gone too: no CF headers on the next request.
  expect(withApiHeaders(API_URL, {})).toEqual({});
  const session = getSession();
  expect(session.deviceId).toBeNull();
  expect(session.token).toBeNull();
  expect(session.pairedWith).toBeNull();
  expect(isServerConfigDone()).toBe(false);
}

async function expectNothingForgotten() {
  expect(await getDevice()).toEqual({ deviceId: 'dev-1', userName: 'friend', deviceName: 'Pixel' });
  expect(await getPrivateKey()).not.toBeNull();
  expect(await getCloudflareAccess()).toEqual(ACCESS);
  expect(Object.keys(withApiHeaders(API_URL, {}))).toHaveLength(2);
  expect(getSession().deviceId).toBe('dev-1');
  expect(getSession().token).toBe('secret-token');
  expect(isServerConfigDone()).toBe(true);
}

test('200: forgets the device, key, Cloudflare values, session and config flag', async () => {
  respond(200, { message: 'Device unregistered.', data: { device_id: 'dev-1' } });
  expect(await unregisterPhone()).toEqual({ kind: 'done' });
  await expectEverythingForgotten();
});

test('the request carries the session token and the Cloudflare values', async () => {
  respond(200, { message: 'Device unregistered.', data: { device_id: 'dev-1' } });
  await unregisterPhone();
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe('http://server.test:8000/auth/unregister');
  expect(init.headers.Authorization).toBe('Bearer secret-token');
  expect(Object.values(init.headers)).toEqual(expect.arrayContaining([ACCESS.clientId, ACCESS.accessKey]));
});

test('403 from the server (already revoked): forgets everything, as on 200', async () => {
  respond(403, { detail: 'Device revoked' });
  expect(await unregisterPhone()).toEqual({ kind: 'done' });
  await expectEverythingForgotten();
});

test.each([401, 403])('a %i from Cloudflare Access (no detail) is not "revoked": refused, nothing forgotten', async (status) => {
  respond(status, '<html>Forbidden</html>');
  expect(await unregisterPhone()).toEqual({ kind: 'refused' });
  await expectNothingForgotten();
});

test('409 (files still waiting): filesWaiting, nothing forgotten', async () => {
  respond(409, { detail: 'Device has files that are not downloaded yet' });
  expect(await unregisterPhone()).toEqual({ kind: 'filesWaiting' });
  await expectNothingForgotten();
});

test('no answer: unreachable, nothing forgotten', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
  expect(await unregisterPhone()).toEqual({ kind: 'unreachable' });
  await expectNothingForgotten();
});

test('5xx: unreachable, nothing forgotten', async () => {
  respond(500, { detail: 'boom' });
  expect(await unregisterPhone()).toEqual({ kind: 'unreachable' });
  await expectNothingForgotten();
});

test.each([401, 422])('%i: rejected with its status and detail, nothing forgotten', async (status) => {
  respond(status, { detail: 'Invalid session' });
  expect(await unregisterPhone()).toEqual({ kind: 'rejected', status, detail: 'Invalid session' });
  await expectNothingForgotten();
});

test('after a 200, a storage failure still clears the rest and the session', async () => {
  respond(200, { message: 'Device unregistered.', data: { device_id: 'dev-1' } });
  jest.mocked(SecureStore.deleteItemAsync).mockRejectedValueOnce(new Error('keystore'));
  expect(await unregisterPhone()).toEqual({ kind: 'done' });
  expect(await getCloudflareAccess()).toBeNull();
  expect(getSession().token).toBeNull();
  expect(isServerConfigDone()).toBe(false);
});
