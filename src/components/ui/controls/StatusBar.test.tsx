import { render, screen } from '@testing-library/react-native';

import { StatusBar, type StatusSegment } from './StatusBar';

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

describe('a quiet segment (`live: false`, the clock) is read but not announced', () => {
  const SEGMENTS: StatusSegment[] = [{ text: 'Connected', dot: true }, { text: '3 files' }, { text: '1:51 PM', live: false }];

  test('the live part leaves it out, so the minute ticking over is not heard', async () => {
    await render(<StatusBar segments={SEGMENTS} testID="s" />);
    expect(screen.getByLabelText('Connected, 3 files').props.accessibilityLiveRegion).toBe('polite');
  });

  test('it is its own element, read after the live part, with no live region', async () => {
    await render(<StatusBar segments={SEGMENTS} testID="s" />);
    const clock = screen.getByLabelText('1:51 PM');
    expect(clock.props.accessible).toBe(true);
    expect(clock.props.accessibilityLiveRegion).toBeUndefined();
  });

  test('it still looks the same: every segment, two bars, the dot', async () => {
    await render(<StatusBar segments={SEGMENTS} testID="s" />);
    for (const text of ['Connected', '3 files', '1:51 PM']) expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getAllByText('|', { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.getAllByTestId(/^s-dot-/, { includeHiddenElements: true })).toHaveLength(1);
  });

  test('the bars are never read out', async () => {
    await render(<StatusBar segments={SEGMENTS} testID="s" />);
    expect(screen.queryAllByText('|')).toHaveLength(0);
  });
});
