// The Properties screen (context/details/1110): a read-only sheet of the user, this phone, the
// paired PC, the server (address from .env, status from the shared connection check) and the
// app, with Unpair, Storage and Delete registry greyed out as "Soon to come".
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { PropertiesState } from '@/constants/screenStates';
import { strings } from '@/constants/strings';
import { checkConnection } from '@/lib/homeCheck';
import { getSession } from '@/state/session';

// Landing runs start-up on mount; keep it pending so nothing calls the server.
jest.mock('@/lib/startup', () => ({ runStartup: jest.fn(() => new Promise(() => {})) }));
// The shared connection check (tested in lib/homeCheck.test.ts); each test picks its result.
jest.mock('@/lib/homeCheck', () => ({ checkConnection: jest.fn() }));
const checkMock = jest.mocked(checkConnection);

const ADDRESS = 'http://192.168.1.20:8000';
let mockAddress: string | null = ADDRESS;
jest.mock('@/constants/config', () =>
  Object.defineProperties(
    { ...jest.requireActual('@/constants/config') },
    {
      SHOW_TESTING_MENU: { get: () => true },
      MIN_CHECKING_MS: { get: () => 0 },
      apiBaseUrl: {
        get: () => () => {
          if (mockAddress === null) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set.');
          return mockAddress;
        },
      },
    },
  ),
);

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { name: 'Postie98', version: '1.0.0' } },
}));

const p = strings.properties;
const c = strings.connection;
const DEVICE_ID = '3f9a7b2c-41d0-4e8f-9a6b-1d2e3f4a5c5a';

const row = (label: string, value: string) => screen.getByLabelText(strings.ui.propertyRow.label(label, value));
const queryRow = (label: string, value: string) => screen.queryByLabelText(strings.ui.propertyRow.label(label, value));

function registered({ paired = true } = {}) {
  getSession().setIdentity({ deviceId: DEVICE_ID, userName: 'friend', deviceName: 'My Android phone' });
  if (paired) getSession().setPairedWith({ pcName: 'DESKTOP-01', deviceId: 'pc-1' });
}

async function open(query = '') {
  await renderRouter('./src/app', { initialUrl: `/properties${query}` });
}

/** Let the connection check (resolved promise, MIN_CHECKING_MS 0) settle. */
const settle = () => act(async () => {});

beforeEach(() => {
  mockAddress = ADDRESS;
  getSession().reset();
  checkMock.mockReset().mockResolvedValue('paired');
});

describe('a registered, paired phone', () => {
  beforeEach(() => registered());

  test('the "Properties" window with every group', async () => {
    await open();
    expect(screen.getByText(p.title)).toBeTruthy();
    for (const group of Object.values(p.groups)) {
      expect(screen.getByRole('header', { name: new RegExp(`^${group}`) })).toBeTruthy();
    }
  });

  test('you, this phone (masked ID), the paired PC', async () => {
    await open();
    expect(row(p.rows.name, 'friend')).toBeTruthy();
    expect(row(p.rows.name, 'My Android phone')).toBeTruthy();
    expect(row(p.rows.deviceId, '3f9a7***c5a')).toBeTruthy();
    expect(screen.queryByText(DEVICE_ID, { includeHiddenElements: true })).toBeNull();
    expect(row(p.rows.name, 'DESKTOP-01')).toBeTruthy();
  });

  test('server: the .env address, Checking… then Connected', async () => {
    let resolve: (r: 'paired') => void = () => {};
    checkMock.mockImplementation(() => new Promise((res) => (resolve = res)));
    await open();
    expect(row(p.rows.address, ADDRESS)).toBeTruthy();
    expect(row(p.rows.status, c.checking)).toBeTruthy();
    await act(async () => resolve('paired'));
    expect(row(p.rows.status, c.connected)).toBeTruthy();
    expect(checkMock).toHaveBeenCalledTimes(1);
  });

  test('a failed check → Can\'t reach server', async () => {
    checkMock.mockResolvedValue('serverError');
    await open();
    await settle();
    expect(row(p.rows.status, c.serverError)).toBeTruthy();
  });

  test('about: the app name and version from the app config', async () => {
    await open();
    expect(row(p.rows.app, 'Postie98')).toBeTruthy();
    expect(row(p.rows.version, '1.0.0')).toBeTruthy();
  });

  test('storage: greyed with the Soon tag, a blank bar and "– of 30 GB used"', async () => {
    await open();
    expect(screen.getByRole('header', { name: `${p.groups.storage}, ${strings.ui.soon}` })).toBeTruthy();
    expect(screen.getByText(p.storageUsed(30))).toBeTruthy();
    expect(screen.getByRole('progressbar').props.accessibilityValue).toEqual({ min: 0, max: 100, now: 0 });
  });

  test('Unpair and Delete registry are disabled and do nothing', async () => {
    await open();
    for (const name of [p.unpair, p.deleteRegistry]) {
      const button = screen.getByRole('button', { name });
      expect(button.props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
      await fireEvent.press(button);
    }
    expect(screen).toHavePathname('/properties');
  });

  test('Delete registry carries "Soon to come" as its hint; the tag beside it is not read again', async () => {
    await open();
    expect(screen.getByRole('button', { name: p.deleteRegistry }).props.accessibilityHint).toBe(strings.ui.soon);
    // Both tags are drawn; only the Storage group's is a screen-reader element of its own.
    expect(screen.getAllByText(strings.ui.soon, { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.getAllByText(strings.ui.soon)).toHaveLength(1);
  });

  test('the title bar\'s _ and ▫ are off', async () => {
    await open();
    for (const name of [strings.ui.titleBar.minimize, strings.ui.titleBar.maximize]) {
      expect(screen.getByRole('button', { name }).props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true }),
      );
    }
  });
});

describe('going back', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    registered();
  });
  afterEach(() => jest.useRealTimers());

  test('Back returns to where Properties was opened from (Home\'s taskbar)', async () => {
    await renderRouter('./src/app', { initialUrl: '/home' });
    await settle();
    await fireEvent.press(screen.getByRole('button', { name: strings.taskbar.properties }));
    expect(screen).toHavePathname('/properties');
    await fireEvent.press(screen.getByRole('button', { name: p.back }));
    expect(screen).toHavePathname('/home');
  });

  test('✕ goes back too', async () => {
    await renderRouter('./src/app', { initialUrl: '/home' });
    await settle();
    await fireEvent.press(screen.getByRole('button', { name: strings.taskbar.properties }));
    await fireEvent.press(screen.getByRole('button', { name: strings.ui.titleBar.close }));
    expect(screen).toHavePathname('/home');
  });

  test('opened directly (nothing to go back to), Back goes to Home', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: p.back }));
    expect(screen).toHavePathname('/home');
  });
});

describe('missing values', () => {
  test('registered but not paired: PC name N/A, server still Connected', async () => {
    registered({ paired: false });
    checkMock.mockResolvedValue('unpaired');
    await open();
    await settle();
    expect(row(p.rows.name, p.notApplicable)).toBeTruthy();
    expect(row(p.rows.status, c.connected)).toBeTruthy();
  });

  test('not registered: Unknown names, N/A device ID, Not connected, and no check', async () => {
    await open();
    await settle();
    expect(screen.getAllByLabelText(strings.ui.propertyRow.label(p.rows.name, p.unknown))).toHaveLength(2);
    expect(row(p.rows.deviceId, p.notApplicable)).toBeTruthy();
    expect(row(p.rows.status, c.notConnected)).toBeTruthy();
    expect(checkMock).not.toHaveBeenCalled();
  });

  test('registered without names (they are optional): Unknown', async () => {
    getSession().setIdentity({ deviceId: DEVICE_ID, userName: null, deviceName: null });
    await open();
    expect(screen.getAllByLabelText(strings.ui.propertyRow.label(p.rows.name, p.unknown))).toHaveLength(2);
  });

  test('no API base URL in .env: address Unknown', async () => {
    registered();
    mockAddress = null;
    await open();
    expect(row(p.rows.address, p.unknown)).toBeTruthy();
  });
});

describe('testing menu: not paired', () => {
  test('the prototype\'s look: Unknown / N/A everywhere, no check', async () => {
    registered();
    await open(`?state=${PropertiesState.NOT_PAIRED}`);
    await settle();
    expect(screen.getAllByLabelText(strings.ui.propertyRow.label(p.rows.name, p.unknown))).toHaveLength(2);
    expect(row(p.rows.deviceId, p.notApplicable)).toBeTruthy();
    expect(row(p.rows.name, p.notApplicable)).toBeTruthy();
    expect(row(p.rows.address, p.unknown)).toBeTruthy();
    expect(row(p.rows.status, p.notApplicable)).toBeTruthy();
    expect(queryRow(p.rows.name, 'friend')).toBeNull();
    expect(checkMock).not.toHaveBeenCalled();
  });
});
