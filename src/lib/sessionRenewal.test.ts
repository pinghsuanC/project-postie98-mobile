// Logging in again after a 401 (context/details/1010): the renewer api/client.ts calls.
import { ApiError, UnreachableError } from '@/api/client';
import { logIn } from '@/lib/login';
import { renewSession } from '@/lib/sessionRenewal';
import { getDevice, getPrivateKey } from '@/lib/storage';
import { getSession } from '@/state/session';

jest.mock('@/lib/login', () => ({ logIn: jest.fn() }));
jest.mock('@/lib/storage', () => ({ getDevice: jest.fn(), getPrivateKey: jest.fn() }));

const KEY = Uint8Array.from({ length: 32 }, (_, i) => i + 1);

beforeEach(() => {
  jest.clearAllMocks();
  getSession().reset();
  getSession().setToken('old-token');
  jest.mocked(getDevice).mockResolvedValue({ deviceId: 'dev-1', userName: 'Ann', deviceName: 'Pixel' });
  jest.mocked(getPrivateKey).mockResolvedValue(KEY);
  jest.mocked(logIn).mockResolvedValue('new-token');
});

it('logs in with the stored device and key and puts the new token in the session', async () => {
  await expect(renewSession()).resolves.toBe(true);
  expect(logIn).toHaveBeenCalledWith('dev-1', KEY);
  expect(getSession().token).toBe('new-token');
});

it('keeps the rest of the session (identity, queue) as it was', async () => {
  getSession().setIdentity({ deviceId: 'dev-1', userName: 'Ann', deviceName: 'Pixel (server)' });
  await renewSession();
  expect(getSession().deviceName).toBe('Pixel (server)');
});

it.each([
  ['a 401', new ApiError(401, 'Invalid challenge or signature')],
  ['a 403 (revoked)', new ApiError(403, 'revoked')],
  ['a 404 (the server forgot this phone)', new ApiError(404, 'not found')],
  ['no answer', new UnreachableError()],
])('reports failure on %s, without throwing, and leaves the token alone', async (_, error) => {
  jest.mocked(logIn).mockRejectedValue(error);
  await expect(renewSession()).resolves.toBe(false);
  // api/client.ts clears it and marks the session lost: one place for both failure paths.
  expect(getSession().token).toBe('old-token');
});

it('reports failure with no stored device', async () => {
  jest.mocked(getDevice).mockResolvedValue(null);
  await expect(renewSession()).resolves.toBe(false);
  expect(logIn).not.toHaveBeenCalled();
});

it('reports failure with no stored key', async () => {
  jest.mocked(getPrivateKey).mockResolvedValue(null);
  await expect(renewSession()).resolves.toBe(false);
  expect(logIn).not.toHaveBeenCalled();
});

it('reports failure when storage cannot be read', async () => {
  jest.mocked(getDevice).mockRejectedValue(new Error('keystore'));
  await expect(renewSession()).resolves.toBe(false);
});
