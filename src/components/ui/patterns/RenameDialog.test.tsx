// The rename popup (2010 RenameDialog, 1070): the name without its extension in a field, the
// extension kept after it, OK / Cancel, and the busy and error looks.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { RENAME_MAX_LENGTH } from '@/constants/config';
import { strings } from '@/constants/strings';
import { layers } from '@/theme';

import { RenameDialog } from './RenameDialog';

const r = strings.ui.renameDialog;

type Props = Partial<Parameters<typeof RenameDialog>[0]>;

async function open(props: Props = {}) {
  const onSubmit = jest.fn();
  const onCancel = jest.fn();
  await render(<RenameDialog fileName="holiday-photo.jpg" onSubmit={onSubmit} onCancel={onCancel} testID="rename" {...props} />);
  return { onSubmit, onCancel };
}

const field = () => screen.getByLabelText(r.label);
const type = async (text: string) => fireEvent.changeText(field(), text);
const okButton = () => screen.getByRole('button', { name: r.ok });
const isDisabled = (button: ReturnType<typeof okButton>) => button.props.accessibilityState?.disabled === true;

describe('look', () => {
  test('a "Rename file" window over the screen', async () => {
    await open();
    expect(screen.getByText(r.title)).toBeTruthy();
    const overlay = StyleSheet.flatten(screen.getByTestId('rename-overlay').props.style);
    expect(overlay).toMatchObject({ position: 'absolute', zIndex: layers.dialog });
  });

  test('the field holds the name without its extension; the extension shows after it', async () => {
    await open();
    expect(field().props.value).toBe('holiday-photo');
    expect(screen.getByText('.jpg')).toBeTruthy();
  });

  test('the extension shows lower-cased, as the server stores it, and .tar.gz as one', async () => {
    await open({ fileName: 'Backup.TAR.GZ' });
    expect(field().props.value).toBe('Backup');
    expect(screen.getByText('.tar.gz')).toBeTruthy();
  });

  test('a name without an extension: no extension text', async () => {
    await open({ fileName: 'README' });
    expect(field().props.value).toBe('README');
    expect(screen.queryByTestId('rename-extension')).toBeNull();
  });

  test(`a counter out of ${RENAME_MAX_LENGTH}`, async () => {
    await open();
    expect(screen.getByText(strings.ui.textField.count(13, RENAME_MAX_LENGTH))).toBeTruthy();
  });

  test('OK and Cancel', async () => {
    await open();
    expect(okButton()).toBeTruthy();
    expect(screen.getByRole('button', { name: r.cancel })).toBeTruthy();
  });

  test('the field takes focus, so the keyboard opens on it', async () => {
    await open();
    expect(field().props.autoFocus).toBe(true);
  });
});

describe('typing', () => {
  test('characters the server refuses are dropped as they are typed', async () => {
    await open();
    await type('holiday.photo!');
    expect(field().props.value).toBe('holidayphoto');
  });

  test(`at most ${RENAME_MAX_LENGTH} characters`, async () => {
    await open();
    await type('a'.repeat(RENAME_MAX_LENGTH + 10));
    expect(field().props.value).toHaveLength(RENAME_MAX_LENGTH);
  });
});

describe('OK', () => {
  test('is off while the name is unchanged', async () => {
    await open();
    expect(isDisabled(okButton())).toBe(true);
  });

  test.each(['', '   '])('is off for a blank name (%j)', async (text) => {
    await open();
    await type(text);
    expect(isDisabled(okButton())).toBe(true);
  });

  test('is off when only spaces around the old name changed', async () => {
    await open();
    await type('  holiday-photo ');
    expect(isDisabled(okButton())).toBe(true);
  });

  test('sends the new name, trimmed, without its extension', async () => {
    const { onSubmit, onCancel } = await open();
    await type('  summer 2026 ');
    expect(isDisabled(okButton())).toBe(false);
    await fireEvent.press(okButton());
    expect(onSubmit).toHaveBeenCalledWith('summer 2026');
    expect(onCancel).not.toHaveBeenCalled();
  });
});

describe('closing', () => {
  test('Cancel', async () => {
    const { onCancel, onSubmit } = await open();
    await fireEvent.press(screen.getByRole('button', { name: r.cancel }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('the title bar ✕', async () => {
    const { onCancel } = await open();
    await fireEvent.press(screen.getByRole('button', { name: strings.ui.titleBar.close }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('busy (while the server renames)', () => {
  test('"Renaming…", the field greyed out, OK, Cancel and ✕ off', async () => {
    const { onCancel, onSubmit } = await open({ busy: true });
    expect(screen.getByText(r.busy)).toBeTruthy();
    expect(field().props.editable).toBe(false);
    expect(isDisabled(okButton())).toBe(true);
    expect(isDisabled(screen.getByRole('button', { name: r.cancel }))).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: strings.ui.titleBar.close, includeHiddenElements: true }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('not busy: no "Renaming…"', async () => {
    await open();
    expect(screen.queryByText(r.busy)).toBeNull();
  });
});

describe('error', () => {
  test('shows under the field, and the field stays editable', async () => {
    await open({ error: strings.serverFiles.rename.badName });
    expect(screen.getByText(strings.serverFiles.rename.badName)).toBeTruthy();
    expect(field().props.editable).toBe(true);
  });

  test('no error: no error line', async () => {
    await open();
    expect(screen.queryByTestId('rename-error')).toBeNull();
  });
});

describe('screen readers hear what changes (Part 4)', () => {
  test('the error line is a polite live region', async () => {
    await open({ error: strings.serverFiles.rename.badName });
    expect(screen.getByText(strings.serverFiles.rename.badName).props.accessibilityLiveRegion).toBe('polite');
  });

  test('"Renaming…" is a polite live region', async () => {
    await open({ busy: true });
    expect(screen.getByText(r.busy).props.accessibilityLiveRegion).toBe('polite');
  });
});
