// The screen's bottom inset (Android's navigation buttons or gesture bar): taskbar screens
// fill it with the Taskbar's grey (it grows taller by the inset); every other screen keeps it
// as teal space, so nothing sits under the system bar. Top, left and right stay padded.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { strings } from '@/constants/strings';
import { colors, spacing } from '@/theme';

// Keep every screen away from the server (as routes.test.tsx).
jest.mock('@/lib/startup', () => ({ runStartup: jest.fn(() => new Promise(() => {})) }));
jest.mock('@/lib/homeCheck', () => ({ checkConnection: jest.fn(async () => 'unpaired') }));
jest.mock('@/api/files', () => ({ getSentFiles: jest.fn(async () => []) }));
jest.mock('@/constants/config', () => ({ ...jest.requireActual('@/constants/config'), MIN_CHECKING_MS: 0 }));

const INSETS = { top: 24, right: 10, bottom: 48, left: 12 };
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => INSETS,
}));

const HIDDEN = { includeHiddenElements: true };
const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, HIDDEN).props.style);
const open = (url: string) => renderRouter('./src/app', { initialUrl: url });

type Element = ReturnType<typeof screen.getByText>;

/** The bottom padding every view above this one adds: the space kept under a screen. */
function bottomPaddingAbove(element: Element): number {
  let total = 0;
  for (let node = element.parent; node; node = node.parent) {
    const style = StyleSheet.flatten(node.props.style);
    if (typeof style?.paddingBottom === 'number') total += style.paddingBottom;
  }
  return total;
}

test('the app root pads the top, left and right, but not the bottom', async () => {
  await open('/register');
  const style = styleOf('app-root');
  expect(style).toMatchObject({ paddingTop: 24, paddingLeft: 12, paddingRight: 10 });
  expect(style.paddingBottom ?? 0).toBe(0);
  expect(style.backgroundColor).toBe(colors.desktop);
});

test.each([
  ['/register', strings.register.title],
  ['/properties', strings.properties.title],
])('%s keeps the bottom inset as space under the screen', async (url, title) => {
  await open(url);
  expect(bottomPaddingAbove(screen.getByText(title))).toBe(48);
});

test.each(['/home', '/server-files', '/upload'])('%s: nothing under the taskbar; it covers the inset itself', async (url) => {
  await open(url);
  expect(bottomPaddingAbove(screen.getByTestId('taskbar'))).toBe(0);
  expect(styleOf('taskbar').paddingBottom).toBe(spacing.xs + 48);
});

// Regression: a spacer under the whole Stack that came and went with the route showed up the
// moment Properties was pressed, while Home was still on screen, and squeezed its taskbar.
test("pressing Properties leaves Home's layout alone: the space belongs to each screen", async () => {
  await open('/home');
  await fireEvent.press(screen.getByRole('button', { name: strings.taskbar.properties }));
  expect(screen).toHavePathname('/properties');
  expect(bottomPaddingAbove(screen.getByTestId('taskbar', HIDDEN))).toBe(0);
  expect(screen.queryByTestId('bottom-inset', HIDDEN)).toBeNull();
});
