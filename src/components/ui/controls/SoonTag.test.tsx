import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { strings } from '@/constants/strings';
import { colors } from '@/theme';

import { SoonTag } from './SoonTag';

test('says "Soon to come" on the pale-yellow tooltip colour', async () => {
  await render(<SoonTag testID="tag" />);
  expect(screen.getByText(strings.ui.soon)).toBeTruthy();
  expect(StyleSheet.flatten(screen.getByTestId('tag').props.style).backgroundColor).toBe(colors.tooltip);
});
