// ListBox (2010): a sunken white scrolling list of rows, or a line of text when it's empty.
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { spacing } from '@/theme';

import { ListBox } from './ListBox';

type Item = { id: string; label: string };
const ITEMS: Item[] = [
  { id: 'a', label: 'First' },
  { id: 'b', label: 'Second' },
];
const keyOf = (item: Item) => item.id;
const row = (item: Item) => <Text>{item.label}</Text>;

async function show(items: Item[] = ITEMS) {
  await render(<ListBox items={items} keyOf={keyOf} renderRow={row} emptyText="Nothing" testID="list" />);
}

it('renders a row per item, in order', async () => {
  await show();
  expect(screen.getAllByText(/First|Second/).map((n) => n.props.children)).toEqual(['First', 'Second']);
  expect(screen.queryByText('Nothing')).toBeNull();
});

it('works without a testID', async () => {
  await render(<ListBox items={ITEMS} keyOf={keyOf} renderRow={row} emptyText="Nothing" />);
  expect(screen.getByText('First')).toBeTruthy();
  expect(screen.queryByTestId('undefined-field')).toBeNull();
});

it('shows emptyText when there are no items', async () => {
  await show([]);
  expect(screen.getByText('Nothing')).toBeTruthy();
});

it('sits in a sunken white field', async () => {
  await show();
  expect(screen.getByTestId('list-field')).toBeTruthy();
  expect(screen.getByTestId('list-field-inner')).toBeTruthy();
});

// Checked on the prop: getByRole only finds `accessible` elements, and making the list
// accessible would merge its rows into one screen-reader stop.
it('is a list for screen readers, with each row its own stop', async () => {
  await show();
  expect(screen.getByTestId('list').props.accessibilityRole).toBe('list');
  expect(screen.getByTestId('list').props.accessible).not.toBe(true);
});

describe('row spacing (2010)', () => {
  const gapOf = () => StyleSheet.flatten(screen.getByTestId('list').props.contentContainerStyle).gap;

  it('rows have a gap between them by default', async () => {
    await show();
    expect(gapOf()).toBe(spacing.md);
  });

  it('packed: rows touch (touch-target rows already space themselves); the padding stays', async () => {
    await render(<ListBox items={ITEMS} keyOf={keyOf} renderRow={row} emptyText="Nothing" testID="list" packed />);
    const style = StyleSheet.flatten(screen.getByTestId('list').props.contentContainerStyle);
    expect(style.gap).toBe(0);
    expect(style.padding).toBe(spacing.md);
  });
});

test('the empty text is a polite live region, so a search that empties the list is heard (Part 4)', async () => {
  await render(<ListBox items={[]} keyOf={keyOf} renderRow={row} emptyText="Nothing" />);
  expect(screen.getByText('Nothing').props.accessibilityLiveRegion).toBe('polite');
});
