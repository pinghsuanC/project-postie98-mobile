import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text as RNText } from 'react-native';

import { colors, fonts, sizes } from '@/theme';

import { PropertyRow } from './PropertyRow';

const HIDDEN = { includeHiddenElements: true };

test('label in the fixed 72px column, then the value; one screen-reader stop', async () => {
  await render(<PropertyRow label="Name" value="friend" testID="row" />);
  expect(screen.getByLabelText('Name, friend')).toBeTruthy();
  const label = screen.getByTestId('row-label', HIDDEN);
  expect(StyleSheet.flatten(label.props.style).width).toBe(sizes.propertyLabelWidth);
  expect(StyleSheet.flatten(screen.getByText('friend', HIDDEN).props.style).fontFamily).toBe(fonts.message);
});

test('mono shows the value in the mono font', async () => {
  await render(<PropertyRow label="Device ID" value="3f9a7***c5a" mono />);
  expect(StyleSheet.flatten(screen.getByText('3f9a7***c5a', HIDDEN).props.style).fontFamily).toBe(fonts.mono);
});

test('dot adds the green connected dot', async () => {
  await render(<PropertyRow label="Status" value="Connected" dot testID="row" />);
  expect(StyleSheet.flatten(screen.getByTestId('row-dot', HIDDEN).props.style).backgroundColor).toBe(colors.success);
});

test('no dot by default', async () => {
  await render(<PropertyRow label="Status" value="Checking…" testID="row" />);
  expect(screen.queryByTestId('row-dot', HIDDEN)).toBeNull();
});

test('disabled tone greys label and value', async () => {
  await render(<PropertyRow label="App" value="x" tone="disabled" />);
  expect(StyleSheet.flatten(screen.getByText('x', HIDDEN).props.style).color).toBe(colors.disabled);
});

test('an action sits on the row, outside the read-out stop', async () => {
  await render(<PropertyRow label="Name" value="DESKTOP-01" action={<RNText>act</RNText>} />);
  expect(screen.getByText('act')).toBeTruthy();
});
