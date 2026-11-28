import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors, sizes } from '@/theme';

import { StatusDot } from './StatusDot';

const HIDDEN = { includeHiddenElements: true };

test('a green round dot of the status-dot size', async () => {
  await render(<StatusDot testID="dot" />);
  const style = StyleSheet.flatten(screen.getByTestId('dot', HIDDEN).props.style);
  expect(style).toMatchObject({
    width: sizes.statusDot,
    height: sizes.statusDot,
    borderRadius: sizes.statusDot / 2,
    backgroundColor: colors.success,
  });
});
