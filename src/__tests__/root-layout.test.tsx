// The root layout keeps the splash screen up until the fonts are loaded (2020 plan step 6).
import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { act, renderRouter, screen } from 'expo-router/testing-library';

import { request } from '@/api/client';
import { fontFiles } from '@/components/ui/fonts';
import { strings } from '@/constants/strings';
import { renewSession } from '@/lib/sessionRenewal';
import { runStartup } from '@/lib/startup';
import { getSession } from '@/state/session';
import { fonts } from '@/theme';

const mockUseFonts = jest.fn();
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: (...args: unknown[]) => mockUseFonts(...args),
}));

jest.mock('@/lib/sessionRenewal', () => ({ renewSession: jest.fn() }));
// Landing's start-up stays on "Connecting…": these tests only check the way back to it.
jest.mock('@/lib/startup', () => ({ runStartup: jest.fn(() => new Promise(() => {})) }));
jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  apiBaseUrl: () => 'http://server.test:8000',
}));

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hideAsync: jest.fn(() => Promise.resolve()),
}));

beforeEach(() => {
  getSession().reset();
  mockUseFonts.mockReset();
  jest.mocked(SplashScreen.hideAsync).mockClear();
});

test('the font files register exactly the families the theme uses', () => {
  expect(Object.keys(fontFiles).sort()).toEqual(Object.values(fonts).sort());
});

test('loads the theme fonts', async () => {
  mockUseFonts.mockReturnValue([true, null]);
  await renderRouter('./src/app', { initialUrl: '/register' });
  expect(mockUseFonts).toHaveBeenCalledWith(fontFiles);
});

test('shows nothing and keeps the splash screen while fonts load', async () => {
  mockUseFonts.mockReturnValue([false, null]);
  await renderRouter('./src/app', { initialUrl: '/register' });
  expect(screen.queryByText(strings.register.title)).toBeNull();
  expect(SplashScreen.hideAsync).not.toHaveBeenCalled();
});

test('renders the app and hides the splash screen once fonts are loaded', async () => {
  mockUseFonts.mockReturnValue([true, null]);
  await renderRouter('./src/app', { initialUrl: '/register' });
  expect(screen.getByText(strings.register.title)).toBeTruthy();
  expect(SplashScreen.hideAsync).toHaveBeenCalled();
});

test('still renders (with system fonts) if a font fails to load', async () => {
  mockUseFonts.mockReturnValue([false, new Error('font failed')]);
  await renderRouter('./src/app', { initialUrl: '/register' });
  expect(screen.getByText(strings.register.title)).toBeTruthy();
  expect(SplashScreen.hideAsync).toHaveBeenCalled();
});

describe('logging in again after a 401 (1010)', () => {
  const fetchMock = jest.fn();
  beforeAll(() => {
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });
  beforeEach(() => {
    fetchMock.mockReset();
    mockUseFonts.mockReturnValue([true, null]);
  });

  test('the app hands the API client its renewer', async () => {
    await renderRouter('./src/app', { initialUrl: '/register' });
    jest.mocked(renewSession).mockImplementation(async () => {
      getSession().setToken('new-token');
      return true;
    });
    getSession().setToken('old-token');
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ detail: 'Invalid or expired session' }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ message: 'ok', data: 'fine' }) });
    await expect(request('/auth/me', { auth: true })).resolves.toBe('fine');
    expect(renewSession).toHaveBeenCalledTimes(1);
  });

  test('a lost session goes back to Landing with no history, and the mark is cleared', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await act(async () => router.push('/register'));
    expect(screen).toHavePathname('/register');
    expect(router.canGoBack()).toBe(true);
    await act(async () => getSession().setSessionLost(true));
    expect(screen).toHavePathname('/');
    expect(screen.getByText(strings.landing.connecting)).toBeTruthy();
    expect(runStartup).toHaveBeenCalled();
    expect(getSession().sessionLost).toBe(false);
    expect(router.canGoBack()).toBe(false);
  });

  test("a lost session whose log-in is refused ends at Landing's Can't sign in, not Register", async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await act(async () => router.push('/register'));
    jest.mocked(runStartup).mockResolvedValueOnce('signInFailed');
    await act(async () => getSession().setSessionLost(true));
    expect(screen).toHavePathname('/');
    expect(screen.getByText(strings.landing.signInFailedTitle)).toBeTruthy();
    expect(screen.getByRole('button', { name: strings.landing.retry })).toBeTruthy();
  });
});
