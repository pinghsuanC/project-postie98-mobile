import { render, screen } from '@testing-library/react-native';

import { StatusBar } from './StatusBar';

test('shows each segment, separated by bars', async () => {
  await render(<StatusBar segments={[{ text: 'Connected' }, { text: '3 files' }, { text: '1:51 PM' }]} testID="s" />);
  expect(screen.getByText('Connected')).toBeTruthy();
  expect(screen.getByText('3 files')).toBeTruthy();
  expect(screen.getByText('1:51 PM')).toBeTruthy();
  expect(screen.getAllByText('|', { includeHiddenElements: true })).toHaveLength(2);
});

test('a segment can carry the green dot', async () => {
  await render(<StatusBar segments={[{ text: 'Connected', dot: true }, { text: '0 files' }]} testID="s" />);
  expect(screen.getAllByTestId(/^s-dot-/, { includeHiddenElements: true })).toHaveLength(1);
});

test('reads as one line for screen readers, without the bars', async () => {
  await render(<StatusBar segments={[{ text: 'Connected' }, { text: '3 files' }]} testID="s" />);
  expect(screen.getByLabelText('Connected, 3 files')).toBeTruthy();
});

test('the bar is a polite live region, so a change in its segments is heard (Part 4)', async () => {
  await render(<StatusBar segments={[{ text: 'Connected' }]} testID="s" />);
  expect(screen.getByLabelText('Connected').props.accessibilityLiveRegion).toBe('polite');
});

describe('the time (Upload and Server status show the clock) is read but not announced', () => {
  const SEGMENTS = [{ text: 'Connected', dot: true }, { text: '3 files' }];
  const show = () => render(<StatusBar segments={SEGMENTS} time="1:51 PM" testID="s" />);

  test('the live part leaves it out, so the minute ticking over is not heard', async () => {
    await show();
    expect(screen.getByLabelText('Connected, 3 files').props.accessibilityLiveRegion).toBe('polite');
  });

  test('it is its own element, read after the live part, with no live region', async () => {
    await show();
    const time = screen.getByLabelText('1:51 PM');
    expect(time.props.accessible).toBe(true);
    expect(time.props.accessibilityLiveRegion).toBeUndefined();
  });

  test('it still looks the same: every segment, the time last, two bars, the dot', async () => {
    await show();
    const texts = screen.getAllByText(/./, { includeHiddenElements: true }).map((t) => t.props.children);
    expect(texts).toEqual(['Connected', '|', '3 files', '|', '1:51 PM']);
    expect(screen.getAllByTestId(/^s-dot-/, { includeHiddenElements: true })).toHaveLength(1);
  });

  test('the bars are never read out', async () => {
    await show();
    expect(screen.queryAllByText('|')).toHaveLength(0);
  });

  test('with no time there is no trailing bar', async () => {
    await render(<StatusBar segments={SEGMENTS} testID="s" />);
    expect(screen.getAllByText('|', { includeHiddenElements: true })).toHaveLength(1);
  });
});
