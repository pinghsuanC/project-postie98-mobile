// The Properties screen (context/details/1110): a read-only sheet of the user, this phone, the
// paired PC, the server (address from .env, status from the shared connection check) and the
// app, with Unpair and Storage greyed out as "Soon to come", and Delete registry from server
// (context/details/1055): a confirm Dialog, then unregister and on to the server-config screen.
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { AccessibilityInfo, BackHandler } from 'react-native';

import { PropertiesState } from '@/constants/screenStates';
import { strings } from '@/constants/strings';
import { checkConnection } from '@/lib/homeCheck';
import { unregisterPhone, type UnregisterOutcome } from '@/lib/unregister';
import { getSession } from '@/state/session';

// Landing runs start-up on mount; keep it pending so nothing calls the server.
jest.mock('@/lib/startup', () => ({ runStartup: jest.fn(() => new Promise(() => {})) }));
// The shared connection check (tested in lib/homeCheck.test.ts); each test picks its result.
jest.mock('@/lib/homeCheck', () => ({ checkConnection: jest.fn() }));
const checkMock = jest.mocked(checkConnection);
// Unregister itself is tested in lib/unregister.test.ts; each test picks its outcome.
jest.mock('@/lib/unregister', () => ({ unregisterPhone: jest.fn() }));
const unregisterMock = jest.mocked(unregisterPhone);
// The server-config screen (where a done unregister goes) checks nothing until a scan.
jest.mock('@/lib/serverConfig', () => ({ applyServerConfig: jest.fn() }));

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
  unregisterMock.mockReset();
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

  test('Unpair is disabled and does nothing', async () => {
    await open();
    const button = screen.getByRole('button', { name: p.unpair });
    expect(button.props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
    await fireEvent.press(button);
    expect(screen).toHavePathname('/properties');
  });

  test('Delete registry is enabled, with no "Soon to come" hint or tag', async () => {
    await open();
    const button = screen.getByRole('button', { name: p.deleteRegistry });
    expect(button.props.accessibilityState).toEqual(expect.objectContaining({ disabled: false }));
    expect(button.props.accessibilityHint).toBeUndefined();
    // Only the Storage group's tag is left.
    expect(screen.getAllByText(strings.ui.soon, { includeHiddenElements: true })).toHaveLength(1);
  });

  test('the title bar\'s _ and ▫ are off', async () => {
    await open();
    for (const name of [strings.ui.titleBar.minimize, strings.ui.titleBar.maximize]) {
      expect(screen.getByRole('button', { name, includeHiddenElements: true }).props.accessibilityState).toEqual(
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

describe('delete registry from server', () => {
  const u = p.unregister;
  type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
  const BACK_EVENT = {} as Parameters<BackListener>[0];
  let backHandlers: BackListener[] = [];
  /** Android's Back: the newest listener first, as React Native does. */
  const pressBack = () => act(async () => {
    [...backHandlers].reverse().some((handler) => handler(BACK_EVENT));
  });

  beforeEach(() => {
    registered();
    backHandlers = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      backHandlers.push(handler);
      return {
        remove: () => {
          backHandlers = backHandlers.filter((h) => h !== handler);
        },
      };
    });
  });
  afterEach(() => jest.restoreAllMocks());

  const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
  const dialog = () => screen.queryByTestId('unregister-dialog');

  async function openConfirm() {
    await open();
    await settle();
    await press(p.deleteRegistry);
    expect(dialog()).toBeTruthy();
  }

  test('the error after Yes is announced: its Dialog takes focus again, like a new one (Part 4)', async () => {
    const send = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => {});
    try {
      unregisterMock.mockResolvedValue({ kind: 'unreachable' });
      await openConfirm();
      const before = send.mock.calls.length;
      await press(u.yes);
      await settle();
      expect(screen.getByText(u.unreachable)).toBeTruthy();
      expect(send.mock.calls.slice(before).some(([, event]) => event === 'focus')).toBe(true);
    } finally {
      send.mockRestore();
    }
  });

  test('opens the warning confirm Dialog and sends nothing yet', async () => {
    await openConfirm();
    expect(dialog()).toBeTruthy();
    expect(screen.getByTestId('unregister-dialog-icon-warning', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getAllByText(u.heading).length).toBeGreaterThan(0);
    expect(screen.getByText(u.confirm)).toBeTruthy();
    expect(screen.getByRole('button', { name: u.yes })).toBeTruthy();
    expect(screen.getByRole('button', { name: u.no })).toBeTruthy();
    expect(unregisterMock).not.toHaveBeenCalled();
  });

  test('the screen behind is hidden from screen readers while the Dialog is open', async () => {
    await openConfirm();
    expect(screen.getByTestId('properties-content', { includeHiddenElements: true }).props.importantForAccessibility).toBe('no-hide-descendants');
  });

  test.each([
    ['No', () => press(p.unregister.no)],
    ['✕', () => press(strings.ui.titleBar.close)],
    ['Android Back', () => pressBack()],
  ])('%s closes it and changes nothing', async (_name, close) => {
    await openConfirm();
    await close();
    expect(dialog()).toBeNull();
    expect(unregisterMock).not.toHaveBeenCalled();
    expect(screen).toHavePathname('/properties');
    expect(getSession().deviceId).toBe(DEVICE_ID);
  });

  test('Yes unregisters, then goes to the server-config screen', async () => {
    unregisterMock.mockResolvedValue({ kind: 'done' });
    await openConfirm();
    await press(u.yes);
    await settle();
    expect(unregisterMock).toHaveBeenCalledTimes(1);
    expect(screen).toHavePathname('/update-server-config');
  });

  test('opened from Home: afterwards the server-config screen is the only screen left', async () => {
    unregisterMock.mockResolvedValue({ kind: 'done' });
    const router = await renderRouter('./src/app', { initialUrl: '/home' });
    await settle();
    await press(strings.taskbar.properties);
    await press(p.deleteRegistry);
    await press(u.yes);
    await settle();
    expect(screen).toHavePathname('/update-server-config');
    // Every route in the history, nested stacks included: nothing left to go Back to.
    type Nav = { routes?: { name: string; state?: Nav }[] };
    const names = (state: Nav | undefined): string[] =>
      (state?.routes ?? []).flatMap((route) => [route.name, ...names(route.state)]);
    expect(names(router.getRouterState() as Nav)).toEqual(['__root', 'update-server-config']);
  });

  test('while it runs, Yes, No and ✕ are off and Back does nothing; it is sent once', async () => {
    let finish: (o: UnregisterOutcome) => void = () => {};
    unregisterMock.mockImplementation(() => new Promise((res) => (finish = res)));
    await openConfirm();
    await press(u.yes);
    for (const name of [u.yes, u.no, strings.ui.titleBar.close]) {
      // Off buttons in a title bar are hidden from screen readers (2010), so look past that,
      // inside the popup only: the window behind it has its own ✕.
      const button = within(dialog()!).getByRole('button', { name, includeHiddenElements: true });
      expect(button.props.accessibilityState).toMatchObject({ disabled: true });
      await fireEvent.press(button);
    }
    await pressBack();
    expect(dialog()).toBeTruthy();
    expect(screen).toHavePathname('/properties');
    expect(unregisterMock).toHaveBeenCalledTimes(1);
    await act(async () => finish({ kind: 'done' }));
    expect(screen).toHavePathname('/update-server-config');
  });

  test('409 (files still waiting): "try again later", OK closes it, the phone stays as it was', async () => {
    unregisterMock.mockResolvedValue({ kind: 'filesWaiting' });
    await openConfirm();
    await press(u.yes);
    await settle();
    expect(screen.getByText(u.filesWaiting)).toBeTruthy();
    expect(screen.getByTestId('unregister-dialog-icon', { includeHiddenElements: true })).toBeTruthy();
    await press(u.ok);
    expect(dialog()).toBeNull();
    expect(screen).toHavePathname('/properties');
    expect(getSession().deviceId).toBe(DEVICE_ID);
  });

  test('unreachable: its error, and Back closes it', async () => {
    unregisterMock.mockResolvedValue({ kind: 'unreachable' });
    await openConfirm();
    await press(u.yes);
    await settle();
    expect(screen.getByText(u.unreachable)).toBeTruthy();
    await pressBack();
    expect(dialog()).toBeNull();
    expect(screen).toHavePathname('/properties');
  });

  test('Cloudflare refused: the shared "turned this phone away" error, nothing forgotten', async () => {
    unregisterMock.mockResolvedValue({ kind: 'refused' });
    await openConfirm();
    await press(u.yes);
    await settle();
    expect(screen.getByText(strings.serverAccess.refused)).toBeTruthy();
    expect(screen.queryByText(strings.ui.dialog.code)).toBeNull();
    await press(u.ok);
    expect(dialog()).toBeNull();
    expect(screen).toHavePathname('/properties');
    expect(getSession().deviceId).toBe(DEVICE_ID);
  });

  test('any other refusal: the error with its code and details', async () => {
    unregisterMock.mockResolvedValue({ kind: 'rejected', status: 401, detail: 'Invalid session' });
    await openConfirm();
    await press(u.yes);
    await settle();
    expect(screen.getByText(u.failed)).toBeTruthy();
    expect(screen.getByText('401')).toBeTruthy();
    expect(screen.getByText('Invalid session')).toBeTruthy();
  });

  test('a failed attempt can be tried again', async () => {
    unregisterMock.mockResolvedValueOnce({ kind: 'unreachable' }).mockResolvedValueOnce({ kind: 'done' });
    await openConfirm();
    await press(u.yes);
    await settle();
    await press(u.ok);
    await press(p.deleteRegistry);
    await press(u.yes);
    await settle();
    expect(unregisterMock).toHaveBeenCalledTimes(2);
    expect(screen).toHavePathname('/update-server-config');
  });
});

describe('delete registry: a phone with nothing to delete', () => {
  test('not registered: the button is off', async () => {
    await open();
    await settle();
    expect(screen.getByRole('button', { name: p.deleteRegistry }).props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  test('the testing menu\'s not-paired look: the button is off', async () => {
    registered();
    await open(`?state=${PropertiesState.NOT_PAIRED}`);
    await settle();
    await fireEvent.press(screen.getByRole('button', { name: p.deleteRegistry }));
    expect(screen.getByRole('button', { name: p.deleteRegistry }).props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
    expect(screen.queryByTestId('unregister-dialog')).toBeNull();
  });
});
