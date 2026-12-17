// Logging in again after a 401 (context/details/1010), end to end: the real API client, renewal
// and log-in, with only fetch, storage and the R2 PUT faked. The fake server accepts one token;
// the session starts with an expired one, as after 24 h.
import { setSessionRenewer } from '@/api/client';
import { getSentFiles } from '@/api/files';
import { putFile } from '@/api/upload';
import { checkConnection } from '@/lib/homeCheck';
import { renameServerFile } from '@/lib/renameFile';
import { sendQueue } from '@/lib/sendQueue';
import { renewSession } from '@/lib/sessionRenewal';
import { getDevice, getPrivateKey } from '@/lib/storage';
import { getSession } from '@/state/session';

jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  apiBaseUrl: () => 'http://server.test:8000',
  MIN_PREPARING_MS: 0,
}));
jest.mock('@/lib/storage', () => ({ getDevice: jest.fn(), getPrivateKey: jest.fn() }));
jest.mock('@/api/upload', () => ({ ...jest.requireActual('@/api/upload'), putFile: jest.fn() }));
jest.mock('@/lib/crypto', () => ({ ...jest.requireActual('@/lib/crypto'), fileChecksum: jest.fn(async () => 'a'.repeat(64)) }));
jest.mock('expo-crypto', () => ({ getRandomBytesAsync: jest.fn() }));
jest.mock('expo-application', () => ({ getAndroidId: jest.fn(() => 'android-id') }));

const FRESH = 'fresh-token';
const PUBLIC = new Set(['/auth/challenge', '/auth/verify-challenge']);

/** What each route answers once the token is accepted. */
const ROUTES: Record<string, unknown> = {
  '/auth/challenge': { challenge: 'Y2hhbGxlbmdl' },
  '/auth/verify-challenge': { token: FRESH },
  '/auth/me': { device_id: 'dev-1', name: 'Pixel', platform: 'android' },
  '/devices/paired': { device: { device_id: 'pc-1', name: 'Desk', platform: 'windows', paired_at: 1 } },
  '/files/sent': [],
  '/files/prepare-batch-upload': { files: [{ client_ref: 'q0', file_id: 'f1', upload_url: 'https://r2.test/f1' }] },
  '/files/finish-batch-upload': { file_ids: ['f1'] },
  '/files/rename-file': { file_id: 'f1', file_name: 'new.txt' },
};

const fetchMock = jest.fn(async (url: string, init: { headers: Record<string, string> }) => {
  const path = new URL(url).pathname;
  const json = (status: number, body: unknown) => ({ ok: status < 300, status, url, json: async () => body });
  if (!PUBLIC.has(path) && init.headers.Authorization !== `Bearer ${FRESH}`) {
    return json(401, { detail: 'Invalid or expired session' });
  }
  return json(200, { message: 'ok', data: ROUTES[path] });
});
globalThis.fetch = fetchMock as unknown as typeof fetch;

const paths = () => fetchMock.mock.calls.map(([url]) => new URL(url).pathname);

beforeAll(() => setSessionRenewer(renewSession));
afterAll(() => setSessionRenewer(null));

beforeEach(() => {
  fetchMock.mockClear();
  getSession().reset();
  getSession().setToken('expired-token');
  jest.mocked(getDevice).mockResolvedValue({ deviceId: 'dev-1', userName: 'Ann', deviceName: 'Pixel' });
  jest.mocked(getPrivateKey).mockResolvedValue(Uint8Array.from({ length: 32 }, (_, i) => i + 1));
  jest.mocked(putFile).mockResolvedValue(undefined);
});

test("Home's connection check logs in again and shows Connected, not Can't reach", async () => {
  await expect(checkConnection()).resolves.toBe('paired');
  expect(paths()).toEqual(['/auth/me', '/auth/challenge', '/auth/verify-challenge', '/auth/me', '/devices/paired']);
  expect(getSession().token).toBe(FRESH);
});

test('the Server status list loads after logging in again', async () => {
  await expect(getSentFiles()).resolves.toEqual([]);
});

test('a rename goes through after logging in again', async () => {
  await expect(renameServerFile('f1', 'new')).resolves.toEqual({ kind: 'done', fileName: 'new.txt' });
});

test('an upload whose session expires before finish still ends sent', async () => {
  getSession().setToken(FRESH);
  getSession().setPairedWith({ pcName: 'Desk', deviceId: 'pc-1' });
  getSession().setUploadQueue([{ id: 'a', uri: 'file:///a.txt', name: 'a.txt', size: 3, status: 'queued' }]);
  jest.mocked(putFile).mockImplementation(async () => {
    getSession().setToken('expired-token'); // the 24 h ran out during the PUT
  });
  await sendQueue();
  expect(getSession().uploadOutcome).toEqual({ kind: 'sent', count: 1 });
  expect(paths()).toEqual([
    '/files/prepare-batch-upload',
    '/files/finish-batch-upload',
    '/auth/challenge',
    '/auth/verify-challenge',
    '/files/finish-batch-upload',
  ]);
});

test('when logging in again fails, the call fails as before and the session is marked lost', async () => {
  jest.mocked(getPrivateKey).mockResolvedValue(null);
  await expect(checkConnection()).resolves.toBe('serverError');
  expect(getSession().token).toBeNull();
  expect(getSession().sessionLost).toBe(true);
});
