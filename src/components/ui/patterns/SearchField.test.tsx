import { fireEvent, render, screen } from '@testing-library/react-native';

import { strings } from '@/constants/strings';

import { SearchField } from './SearchField';

const f = strings.ui.fileList;
const HIDDEN = { includeHiddenElements: true };

test('the label is hidden but read, and the placeholder says Search', async () => {
  await render(<SearchField value="" onChangeText={() => {}} testID="s" />);
  expect(screen.queryByText(f.search)).toBeNull();
  const input = screen.getByLabelText(f.search);
  expect(input.props.placeholder).toBe(f.search);
});

test('shows the search icon', async () => {
  await render(<SearchField value="" onChangeText={() => {}} testID="s" />);
  expect(screen.getByTestId('s-icon', HIDDEN)).toBeTruthy();
});

test('typing calls onChangeText', async () => {
  const onChangeText = jest.fn();
  await render(<SearchField value="" onChangeText={onChangeText} testID="s" />);
  await fireEvent.changeText(screen.getByLabelText(f.search), 'photo');
  expect(onChangeText).toHaveBeenCalledWith('photo');
});
