// FileList (2010), the server variant: a ListBox of files, each with its name (cut to
// FILE_NAME_MAX) and a "size · type · Uploaded when" line, plus the file's status when it has one.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { strings } from '@/constants/strings';
import { sizes, spacing, tones } from '@/theme';

import { FileList, type FileRow, type UploadRow } from './FileList';

const NOW = new Date(2026, 10, 13, 18, 0);
const at = (date: Date) => Math.floor(date.getTime() / 1000);

const FILES: FileRow[] = [
  { id: 'f-1', name: 'holiday-photo.jpg', size: 2.3 * 1024 ** 2, createdAt: at(new Date(2026, 10, 13, 16, 12)) },
  { id: 'f-2', name: 'IMG_20261110_093512.jpg', size: 3.2 * 1024 ** 2, createdAt: at(new Date(2026, 10, 10, 9, 35)) },
  { id: 'f-3', name: 'notes.txt', size: 2150, createdAt: at(new Date(2026, 10, 12, 8, 0)), status: 'Pending' },
];

async function show(files = FILES) {
  await render(<FileList files={files} emptyText="No files" now={NOW} testID="files" />);
}

it('each row: the name and a "size · type · Uploaded when" line', async () => {
  await show();
  expect(screen.getByText('holiday-photo.jpg')).toBeTruthy();
  expect(screen.getByText('2.3 MB · JPG · Uploaded Today 4:12 PM')).toBeTruthy();
});

it('cuts long names but keeps the full name for screen readers', async () => {
  await show();
  expect(screen.getByText('IMG_20261110_093512.…')).toBeTruthy();
  const detail = '3.2 MB · JPG · Uploaded Nov 10';
  expect(screen.getByLabelText(strings.format.rowLabel('IMG_20261110_093512.jpg', detail))).toBeTruthy();
});

it('a row with a status shows it after the date, in the same muted tone', async () => {
  await show();
  const line = screen.getByText('2.1 KB · TXT · Uploaded Yesterday · Pending');
  expect(StyleSheet.flatten(line.props.style).color).toBe(tones.muted);
});

it('a name without an extension leaves the type out', async () => {
  await show([{ ...FILES[0], name: 'Makefile' }]);
  expect(screen.getByText('2.3 MB · Uploaded Today 4:12 PM')).toBeTruthy();
});

it('shows emptyText when there are no files', async () => {
  await show([]);
  expect(screen.getByText('No files')).toBeTruthy();
});

describe('pressable rows (server variant, 1070 rename)', () => {
  const detail = '2.3 MB · JPG · Uploaded Today 4:12 PM';

  test('without onPressRow, rows are not buttons', async () => {
    await show();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  test('with onPressRow, each row is a button with the full name, its line and a hint', async () => {
    await render(<FileList files={FILES} emptyText="No files" now={NOW} onPressRow={jest.fn()} rowHint="Opens rename" />);
    expect(screen.getAllByRole('button')).toHaveLength(FILES.length);
    const row = screen.getByRole('button', { name: strings.format.rowLabel('holiday-photo.jpg', detail) });
    expect(row.props.accessibilityHint).toBe('Opens rename');
  });

  test("a press calls onPressRow with that row's id", async () => {
    const onPressRow = jest.fn();
    await render(<FileList files={FILES} emptyText="No files" now={NOW} onPressRow={onPressRow} />);
    await fireEvent.press(screen.getByRole('button', { name: strings.format.rowLabel('holiday-photo.jpg', detail) }));
    expect(onPressRow).toHaveBeenCalledWith('f-1');
  });

  test('a pressable row is at least a touch target tall, its lines centred', async () => {
    await render(<FileList files={FILES} emptyText="No files" now={NOW} onPressRow={jest.fn()} />);
    const row = StyleSheet.flatten(screen.getAllByRole('button')[0].props.style);
    expect(row.minHeight).toBe(sizes.touchTarget);
    expect(row.justifyContent).toBe('center');
  });

  test('a plain row is not stretched to a touch target', async () => {
    await show();
    const plain = StyleSheet.flatten(screen.getByLabelText(strings.format.rowLabel('holiday-photo.jpg', detail)).props.style);
    expect(plain.minHeight).toBeUndefined();
  });
});

describe('upload variant', () => {
  const rows: UploadRow[] = [
    { id: 'u-1', name: 'holiday-photo.jpg', size: 2.3 * 1024 ** 2, status: 'queued' },
    { id: 'u-2', name: 'report-final.pdf', size: 845 * 1024, status: 'sending', progress: 0.45 },
    { id: 'u-3', name: 'screen-recording.mp4', size: 48 * 1024 ** 2, status: 'waiting' },
    { id: 'u-4', name: 'notes.txt', size: 2048, status: 'failed' },
  ];

  async function showUpload(onRemove = jest.fn()) {
    await render(<FileList variant="upload" files={rows} onRemove={onRemove} emptyText="Empty" testID="q" />);
    return onRemove;
  }

  it('each row shows the name and the size', async () => {
    await showUpload();
    expect(screen.getByText('holiday-photo.jpg')).toBeTruthy();
    expect(screen.getByText('2.3 MB')).toBeTruthy();
  });

  it('a queued row has a ✕ that removes it', async () => {
    const onRemove = await showUpload();
    await fireEvent.press(screen.getByRole('button', { name: strings.ui.fileList.remove('holiday-photo.jpg') }));
    expect(onRemove).toHaveBeenCalledWith('u-1');
  });

  it('only queued rows have a ✕', async () => {
    await showUpload();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('the row being sent shows its percent, with no mini bar', async () => {
    await showUpload();
    expect(screen.getByText(strings.ui.fileList.percent(45))).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  // A right-aligned box with a minimum width: at normal text sizes the size beside it doesn't
  // move as 9% becomes 10% and 100%; with larger system text (up to 2×) the box grows instead
  // of wrapping "100%" onto two lines.
  it('the percent sits in a minimum-width box that can grow, right-aligned', async () => {
    await showUpload();
    const box = StyleSheet.flatten(screen.getByTestId('upload-row-percent').props.style);
    expect(box.minWidth).toBe(sizes.uploadRowPercent);
    expect(box.width).toBeUndefined();
    expect(StyleSheet.flatten(screen.getByText(strings.ui.fileList.percent(45)).props.style).textAlign).toBe('right');
  });

  // Rounded down: 100% only once every byte is written, not at 99.5%.
  it('the percent is rounded down', async () => {
    await render(
      <FileList
        variant="upload"
        files={[{ id: 'x', name: 'big.mp4', size: 1, status: 'sending', progress: 0.996 }]}
        onRemove={() => {}}
        emptyText=""
      />,
    );
    expect(screen.getByText(strings.ui.fileList.percent(99))).toBeTruthy();
  });

  it('a waiting row says Waiting, muted', async () => {
    await showUpload();
    expect(StyleSheet.flatten(screen.getByText(strings.ui.fileList.waiting).props.style).color).toBe(tones.muted);
  });

  it('a failed row says Failed, in the error tone', async () => {
    await showUpload();
    expect(StyleSheet.flatten(screen.getByText(strings.ui.fileList.failed).props.style).color).toBe(tones.error);
  });

  it('each row is one screen-reader stop with its name, size and status', async () => {
    await showUpload();
    expect(screen.getByLabelText(strings.ui.fileList.rowLabel('holiday-photo.jpg', '2.3 MB'))).toBeTruthy();
    expect(screen.getByLabelText(strings.ui.fileList.rowLabel('notes.txt', '2 KB', strings.ui.fileList.failed))).toBeTruthy();
    expect(screen.getByLabelText(strings.ui.fileList.rowLabel('report-final.pdf', '845 KB', strings.ui.fileList.percent(45)))).toBeTruthy();
  });

  describe('pressable rows (1090 rename)', () => {
    async function showPressable(onPressRow = jest.fn(), onRemove = jest.fn()) {
      await render(
        <FileList variant="upload" files={rows} onRemove={onRemove} onPressRow={onPressRow} rowHint="Opens rename" emptyText="Empty" />,
      );
      return { onPressRow, onRemove };
    }
    const info = (name: string, size: string, status?: string) => screen.getByRole('button', { name: strings.ui.fileList.rowLabel(name, size, status) });

    it("a queued row's name and size are a button with the hint; a press calls onPressRow with its id", async () => {
      const { onPressRow, onRemove } = await showPressable();
      const row = info('holiday-photo.jpg', '2.3 MB');
      expect(row.props.accessibilityHint).toBe('Opens rename');
      await fireEvent.press(row);
      expect(onPressRow).toHaveBeenCalledWith('u-1');
      expect(onRemove).not.toHaveBeenCalled();
    });

    it('the ✕ still only removes the file', async () => {
      const { onPressRow, onRemove } = await showPressable();
      await fireEvent.press(screen.getByRole('button', { name: strings.ui.fileList.remove('holiday-photo.jpg') }));
      expect(onRemove).toHaveBeenCalledWith('u-1');
      expect(onPressRow).not.toHaveBeenCalled();
    });

    it('sending, waiting and failed rows are not buttons', async () => {
      await showPressable();
      // The queued row's info and its ✕: nothing else.
      expect(screen.getAllByRole('button')).toHaveLength(2);
      expect(screen.getByLabelText(strings.ui.fileList.rowLabel('notes.txt', '2 KB', strings.ui.fileList.failed)).props.accessibilityRole).toBeUndefined();
    });

    it('the button part is at least a touch target tall', async () => {
      await showPressable();
      const style = StyleSheet.flatten(info('holiday-photo.jpg', '2.3 MB').props.style);
      expect(style.minHeight).toBe(sizes.touchTarget);
    });
  });

  it('long names are cut', async () => {
    await render(
      <FileList
        variant="upload"
        files={[{ id: 'x', name: 'IMG_20261110_093512.jpg', size: 1, status: 'queued' }]}
        onRemove={jest.fn()}
        emptyText="Empty"
      />,
    );
    expect(screen.getByText('IMG_20261110_093512.…')).toBeTruthy();
  });

  it('no rows: the empty text', async () => {
    await render(<FileList variant="upload" files={[]} onRemove={jest.fn()} emptyText="Your upload queue is empty" />);
    expect(screen.getByText('Your upload queue is empty')).toBeTruthy();
  });
});

describe('row spacing: tappable rows are packed (2010)', () => {
  const gapOf = () => StyleSheet.flatten(screen.getByTestId('files').props.contentContainerStyle).gap;
  const upload: UploadRow[] = [{ id: 'u-1', name: 'a.txt', size: 1, status: 'queued' }];

  test('server rows: a gap without onPressRow, none with it', async () => {
    await show();
    expect(gapOf()).toBe(spacing.md);
    await render(<FileList files={FILES} emptyText="No files" now={NOW} onPressRow={jest.fn()} testID="files" />);
    expect(gapOf()).toBe(0);
  });

  test('upload rows: a gap without onPressRow, none with it', async () => {
    await render(<FileList variant="upload" files={upload} onRemove={jest.fn()} emptyText="" testID="files" />);
    expect(gapOf()).toBe(spacing.md);
    await render(<FileList variant="upload" files={upload} onRemove={jest.fn()} onPressRow={jest.fn()} emptyText="" testID="files" />);
    expect(gapOf()).toBe(0);
  });
});
