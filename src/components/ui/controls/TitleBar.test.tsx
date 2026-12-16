import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { strings } from '@/constants/strings';
import { colors, sizes, spacing } from '@/theme';

import { TitleBar } from './TitleBar';

const { minimize, maximize, close } = strings.ui.titleBar;
const button = (name: string) => screen.getByRole('button', { name });
// Disabled buttons are hidden from screen readers, so tests that check them look past that.
const anyButton = (name: string) => screen.getByRole('button', { name, includeHiddenElements: true });

test('shows the title', async () => {
  await render(<TitleBar title="POSTIE98.EXE" />);
  expect(screen.getByText('POSTIE98.EXE')).toBeTruthy();
});

test('the title is one header for screen readers', async () => {
  await render(<TitleBar title="POSTIE98.EXE" />);
  expect(screen.getByRole('header', { name: 'POSTIE98.EXE' })).toBeTruthy();
});

test('a long title wraps instead of being cut to one line', async () => {
  await render(<TitleBar title="A VERY LONG WINDOW TITLE THAT NEEDS TWO LINES AT LARGE FONT SIZES" />);
  expect(screen.getByRole('header').props.numberOfLines).toBeUndefined();
});

test('the buttons stay at the top when the title wraps', async () => {
  await render(<TitleBar title="T" />);
  expect(StyleSheet.flatten(screen.getByTestId('title-buttons').props.style).alignSelf).toBe('flex-start');
});

test('with no handlers, all three buttons are disabled', async () => {
  await render(<TitleBar title="T" />);
  for (const name of [minimize, maximize, close]) {
    expect(anyButton(name).props.accessibilityState).toMatchObject({ disabled: true });
  }
});

test('disabled buttons are hidden from screen readers: no dead stops', async () => {
  await render(<TitleBar title="T" />);
  for (const name of [minimize, maximize, close]) {
    expect(screen.queryByRole('button', { name })).toBeNull();
    // Both platforms' props, as Gif and the camera hide theirs (TalkBack reads the Android one).
    expect(anyButton(name).props.importantForAccessibility).toBe('no-hide-descendants');
    expect(anyButton(name).props.accessibilityElementsHidden).toBe(true);
  }
});

test('an enabled ✕ is a screen-reader stop', async () => {
  await render(<TitleBar title="T" onClose={() => {}} />);
  expect(button(close)).toBeTruthy();
});

// 16 px buttons 2 px apart: a 15 px slop on each would overlap its neighbours by 28 px, so a
// disabled _ or ▫ could take a tap meant for ✕. Only enabled buttons grow towards 44 px.
test('only an enabled button gets the larger touch area', async () => {
  await render(<TitleBar title="T" onClose={() => {}} />);
  expect(button(close).props.hitSlop).toBe((sizes.touchTarget - sizes.titleButtonHeight) / 2);
  for (const name of [minimize, maximize]) {
    expect(anyButton(name).props.hitSlop).toBeUndefined();
  }
});

test('onClose enables only ✕; minimize and maximize stay disabled (no window can minimize)', async () => {
  const onClose = jest.fn();
  await render(<TitleBar title="T" onClose={onClose} />);

  expect(button(close).props.accessibilityState).toMatchObject({ disabled: false });
  for (const other of [minimize, maximize]) {
    expect(anyButton(other).props.accessibilityState).toMatchObject({ disabled: true });
  }

  await fireEvent.press(button(close));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('an enabled button sinks while held and comes back up when released', async () => {
  await render(<TitleBar title="T" onClose={() => {}} />);
  const edge = () => StyleSheet.flatten(screen.getByTestId('title-close').props.style).borderTopColor;
  expect(edge()).toBe(colors.bevelLight);
  await fireEvent(button(close), 'pressIn');
  expect(edge()).toBe(colors.bevelDark);
  await fireEvent(button(close), 'pressOut');
  expect(edge()).toBe(colors.bevelLight);
});

// The pictograms are drawn shapes, not font characters: the message font has no □ or ✕.
const ink = (id: string) => {
  const s = StyleSheet.flatten(screen.getByTestId(id, { includeHiddenElements: true }).props.style);
  return s.backgroundColor ?? s.borderColor;
};

test.each(['minimize', 'maximize', 'close'])('the %s glyph is drawn, not typed', async (kind) => {
  await render(<TitleBar title="T" onClose={() => {}} />);
  expect(screen.getByTestId(`title-${kind}-glyph`, { includeHiddenElements: true })).toBeTruthy();
  for (const char of ['_', '□', '✕']) expect(screen.queryByText(char)).toBeNull();
});

test('an enabled glyph is drawn in the text colour, with no shadow', async () => {
  await render(<TitleBar title="T" onClose={() => {}} />);
  expect(ink('title-close-glyph-ink')).toBe(colors.text);
  expect(screen.queryByTestId('title-close-glyph-shadow')).toBeNull();
});

test('a disabled glyph is grey with the engraved white shadow', async () => {
  await render(<TitleBar title="T" />);
  for (const kind of ['minimize', 'maximize', 'close']) {
    expect(ink(`title-${kind}-glyph-ink`)).toBe(colors.disabled);
    expect(ink(`title-${kind}-glyph-shadow`)).toBe(colors.disabledShadow);
  }
});

test('the three buttons are evenly spaced, with no extra spacer', async () => {
  await render(<TitleBar title="T" />);
  const row = screen.getByTestId('title-buttons');
  expect(StyleSheet.flatten(row.props.style).gap).toBe(spacing.xs);
  expect(row.children).toHaveLength(3);
});

test('a disabled button ignores presses', async () => {
  const onClose = jest.fn();
  await render(<TitleBar title="T" onClose={onClose} />);
  await fireEvent.press(anyButton(minimize));
  await fireEvent.press(anyButton(maximize));
  expect(onClose).not.toHaveBeenCalled();
});
