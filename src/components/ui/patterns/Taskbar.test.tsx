import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { strings } from '@/constants/strings';
import { colors, sizes, spacing } from '@/theme';

import { Taskbar } from './Taskbar';

const HIDDEN = { includeHiddenElements: true };

// Android's navigation bar (buttons or gesture bar) covers the screen's bottom by this inset.
let mockInsets = { top: 0, right: 0, bottom: 0, left: 0 };
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => mockInsets }));

beforeEach(() => {
  mockInsets = { top: 0, right: 0, bottom: 0, left: 0 };
});

test('shows the Properties start button with the gear icon', async () => {
  await render(<Taskbar onProperties={jest.fn()} testID="t" />);
  expect(screen.getByRole('button', { name: strings.taskbar.properties })).toBeTruthy();
  expect(screen.getByTestId('t-gear', HIDDEN)).toBeTruthy();
});

test('pressing Properties calls onProperties', async () => {
  const onProperties = jest.fn();
  await render(<Taskbar onProperties={onProperties} />);
  await fireEvent.press(screen.getByRole('button', { name: strings.taskbar.properties }));
  expect(onProperties).toHaveBeenCalledTimes(1);
});

test('is a face-grey strip with a light top edge, at least the taskbar height', async () => {
  await render(<Taskbar onProperties={jest.fn()} testID="t" />);
  const style = StyleSheet.flatten(screen.getByTestId('t').props.style);
  expect(style.backgroundColor).toBe(colors.face);
  expect(style.borderTopColor).toBe(colors.bevelLight);
  expect(style.minHeight).toBe(sizes.taskbarHeight);
});

test('grows taller by the bottom inset: grey under the navigation bar, button above it', async () => {
  mockInsets = { top: 24, right: 0, bottom: 48, left: 0 };
  await render(<Taskbar onProperties={jest.fn()} testID="t" />);
  const style = StyleSheet.flatten(screen.getByTestId('t').props.style);
  expect(style.paddingBottom).toBe(spacing.xs + 48);
  expect(style.paddingTop).toBe(spacing.xs);
  expect(style.minHeight).toBe(sizes.taskbarHeight + 48);
  expect(style.backgroundColor).toBe(colors.face);
});

test('no inset: the normal-height bar', async () => {
  await render(<Taskbar onProperties={jest.fn()} testID="t" />);
  const style = StyleSheet.flatten(screen.getByTestId('t').props.style);
  expect(style.paddingBottom).toBe(spacing.xs);
  expect(style.minHeight).toBe(sizes.taskbarHeight);
});
