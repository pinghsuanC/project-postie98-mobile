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

test('is a face-grey strip with a light top edge, the taskbar height', async () => {
  await render(<Taskbar onProperties={jest.fn()} testID="t" />);
  const style = StyleSheet.flatten(screen.getByTestId('t').props.style);
  expect(style.backgroundColor).toBe(colors.face);
  expect(style.borderTopColor).toBe(colors.bevelLight);
  expect(style.height).toBe(sizes.taskbarHeight);
});

test('grows taller by the bottom inset; the button fills it down to a 2 px margin', async () => {
  mockInsets = { top: 24, right: 0, bottom: 48, left: 0 };
  await render(<Taskbar onProperties={jest.fn()} testID="t" />);
  const style = StyleSheet.flatten(screen.getByTestId('t').props.style);
  expect(style).toMatchObject({
    height: sizes.taskbarHeight + 48,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
    backgroundColor: colors.face,
  });
  expect(StyleSheet.flatten(screen.getByTestId('t-button').props.style).flexGrow).toBe(1);
});

test('the label and gear sit in the middle of the whole button, navigation area included', async () => {
  mockInsets = { top: 0, right: 0, bottom: 48, left: 0 };
  await render(<Taskbar onProperties={jest.fn()} testID="t" />);
  const inner = StyleSheet.flatten(screen.getByTestId('t-button-inner').props.style);
  expect(inner).toMatchObject({ flexGrow: 1, justifyContent: 'center', alignItems: 'center' });
  // Nothing pads the content up or down: centred in the full height.
  expect(inner.paddingBottom).toBeUndefined();
  expect(inner.paddingVertical).toBe(spacing.sm);
});

test('no inset: the normal-height bar', async () => {
  await render(<Taskbar onProperties={jest.fn()} testID="t" />);
  expect(StyleSheet.flatten(screen.getByTestId('t').props.style).height).toBe(sizes.taskbarHeight);
});

// Regression: with only a minHeight, the bar's height was open-ended, so the start button
// (which grows to fill its parent) stretched the bar up over the whole screen on the phone.
// Jest doesn't lay out views, so this pins the cause: the bar's height is fixed.
test('the bar has a fixed height, so the filling button cannot stretch it', async () => {
  mockInsets = { top: 0, right: 0, bottom: 48, left: 0 };
  await render(<Taskbar onProperties={jest.fn()} testID="t" />);
  const style = StyleSheet.flatten(screen.getByTestId('t').props.style);
  expect(style.height).toBe(sizes.taskbarHeight + 48);
  expect(style.minHeight).toBeUndefined();
});

describe('disabled (a popup is open on the screen above)', () => {
  test('the button is off and pressing it does nothing', async () => {
    const onProperties = jest.fn();
    await render(<Taskbar onProperties={onProperties} disabled testID="t" />);
    const button = screen.getByRole('button', { name: strings.taskbar.properties, ...HIDDEN });
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(button);
    expect(onProperties).not.toHaveBeenCalled();
  });

  test('the bar is hidden from screen readers while off, and not otherwise', async () => {
    await render(<Taskbar onProperties={jest.fn()} disabled testID="t" />);
    expect(screen.getByTestId('t', HIDDEN).props.importantForAccessibility).toBe('no-hide-descendants');
    expect(screen.getByTestId('t', HIDDEN).props.accessibilityElementsHidden).toBe(true);
    await screen.rerender(<Taskbar onProperties={jest.fn()} testID="t" />);
    expect(screen.getByTestId('t').props.importantForAccessibility).toBe('auto');
    expect(screen.getByTestId('t').props.accessibilityElementsHidden).toBe(false);
  });
});
