// Properties' values (context/details/1110): the masked device ID, Unknown vs N/A, the server
// address from .env, the server status read from the shared connection check, the app's name
// and version.
import Constants from 'expo-constants';

import { apiBaseUrl } from '@/constants/config';
import { strings } from '@/constants/strings';

import { appInfo, maskDeviceId, orNotApplicable, orUnknown, serverAddress, serverStatus } from './properties';

jest.mock('@/constants/config', () => ({ ...jest.requireActual('@/constants/config'), apiBaseUrl: jest.fn() }));
const apiBaseUrlMock = jest.mocked(apiBaseUrl);

jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: null } }));
const constants = Constants as unknown as { expoConfig: { name?: string; version?: string } | null };

const p = strings.properties;
const c = strings.connection;

describe('maskDeviceId', () => {
  test('keeps the first 5 and last 3 characters', () => {
    expect(maskDeviceId('3f9a7b2c-41d0-4e8f-9a6b-1d2e3f4a5c5a')).toBe('3f9a7***c5a');
  });

  test('a short ID is hidden whole', () => {
    expect(maskDeviceId('12345678')).toBe('***');
    expect(maskDeviceId('')).toBe('***');
  });
});

describe('Unknown and N/A', () => {
  test.each([null, undefined, '', '   '])('%p → Unknown / N/A', (value) => {
    expect(orUnknown(value)).toBe(p.unknown);
    expect(orNotApplicable(value)).toBe(p.notApplicable);
  });

  test('a value is shown as it is', () => {
    expect(orUnknown('friend')).toBe('friend');
    expect(orNotApplicable('DESKTOP-01')).toBe('DESKTOP-01');
  });
});

describe('serverAddress', () => {
  test('the API base URL from .env, as config gives it', () => {
    apiBaseUrlMock.mockReturnValue('http://192.168.1.20:8000');
    expect(serverAddress()).toBe('http://192.168.1.20:8000');
  });

  test('null when it isn\'t set (config throws)', () => {
    apiBaseUrlMock.mockImplementation(() => {
      throw new Error('EXPO_PUBLIC_API_BASE_URL is not set.');
    });
    expect(serverAddress()).toBeNull();
  });
});

describe('serverStatus', () => {
  test('not registered → Not connected, whatever the check says', () => {
    expect(serverStatus(false, 'paired')).toEqual({ text: c.notConnected, dot: false });
    expect(serverStatus(false, 'checking')).toEqual({ text: c.notConnected, dot: false });
  });

  test('checking → Checking…', () => {
    expect(serverStatus(true, 'checking')).toEqual({ text: c.checking, dot: false });
  });

  test.each(['paired', 'unpaired'] as const)('%s → Connected with the dot (logged in, paired or not)', (connection) => {
    expect(serverStatus(true, connection)).toEqual({ text: c.connected, dot: true });
  });

  test('Cloudflare refused → Server refused', () => {
    expect(serverStatus(true, 'refused')).toEqual({ text: c.refused, dot: false });
  });

  test('a failed check → Can\'t reach server', () => {
    expect(serverStatus(true, 'serverError')).toEqual({ text: c.serverError, dot: false });
  });
});

describe('appInfo', () => {
  test('name and version from the app config', () => {
    constants.expoConfig = { name: 'Postie98', version: '1.0.0' };
    expect(appInfo()).toEqual({ name: 'Postie98', version: '1.0.0' });
  });

  test('null when the config is missing', () => {
    constants.expoConfig = null;
    expect(appInfo()).toEqual({ name: null, version: null });
  });
});
