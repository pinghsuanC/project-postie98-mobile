import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text as RNText } from 'react-native';

import { strings } from '@/constants/strings';
import { colors } from '@/theme';

import { GroupBox } from './GroupBox';

test('shows its label as a header, and its children', async () => {
  await render(
    <GroupBox label="This phone">
      <RNText>inside</RNText>
    </GroupBox>,
  );
  expect(screen.getByRole('header', { name: 'This phone' })).toBeTruthy();
  expect(screen.getByText('inside')).toBeTruthy();
  expect(screen.queryByText(strings.ui.soon)).toBeNull();
});

test('soon: the label greys out and the "Soon to come" tag shows, read with the label', async () => {
  await render(<GroupBox label="Storage" soon />);
  expect(StyleSheet.flatten(screen.getByText('Storage').props.style).color).toBe(colors.disabled);
  expect(screen.getByText(strings.ui.soon)).toBeTruthy();
  expect(screen.getByRole('header', { name: `Storage, ${strings.ui.soon}` })).toBeTruthy();
});
