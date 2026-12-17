// Shared UI components read only shared text (context/details/2010, 2026-12-16): `strings.ui`
// (and `strings.format`), never one screen's group, and the list texts Upload and Server status
// share are defined once.
import { strings } from '@/constants/strings';

// Node's fs, typed here: the project has no Node types (it's an app), and only this test reads files.
type Fs = {
  readdirSync(dir: string): string[];
  readFileSync(path: string, encoding: 'utf8'): string;
  statSync(path: string): { isDirectory(): boolean };
};
const { readdirSync, readFileSync, statSync } = jest.requireActual<Fs>('fs');
const join = (...parts: string[]) => parts.join('/');

/** Jest runs from the project root. */
const UI_DIR = 'src/components/ui';
/**
 * The groups a shared component may read. `taskbar` is the Taskbar component's own group, not a
 * screen's; `ts` is "strings.ts" in a comment.
 */
const SHARED_GROUPS = new Set(['ui', 'format', 'connection', 'serverAccess', 'taskbar', 'ts']);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

test('no shared UI component reads a screen group of strings', () => {
  const files = sourceFiles(UI_DIR);
  expect(files).toContain('src/components/ui/patterns/RenameDialog.tsx'); // the scan really ran
  const offenders = files.flatMap((path) => {
    const groups = [...readFileSync(path, 'utf8').matchAll(/\bstrings\.(\w+)/g)].map((m) => m[1]);
    return groups.filter((group) => !SHARED_GROUPS.has(group)).map((group) => `${path}: strings.${group}`);
  });
  expect(offenders).toEqual([]);
});

describe('the rename popup (RenameDialog)', () => {
  test('its own text lives in strings.ui.renameDialog, unchanged', () => {
    const d = strings.ui.renameDialog;
    expect([d.title, d.label, d.ok, d.cancel, d.busy]).toEqual(['Rename file', 'File name', 'OK', 'Cancel', 'Renaming…']);
    expect(d.extensionLabel('.png')).toBe('Extension .png, kept');
  });

  test("Server status keeps only what it shows itself (the error lines and notices)", () => {
    expect(Object.keys(strings.serverFiles.rename).sort()).toEqual(['badName', 'gone', 'locked', 'ok', 'rejected', 'unreachable']);
  });
});

describe('file lists (FileList, Upload and Server status)', () => {
  const f = strings.ui.fileList;

  test('the shared texts, defined once, unchanged', () => {
    expect(f.search).toBe('Search files');
    expect(f.noMatch('cat')).toBe('No files match "cat"');
    expect([f.fileCount(1), f.fileCount(3)]).toEqual(['1 file', '3 files']);
    expect(f.rowHint).toBe('Opens rename');
  });

  test("a queued row's texts, unchanged", () => {
    expect([f.waiting, f.failed, f.percent(42)]).toEqual(['Waiting', 'Failed', '42%']);
    expect(f.remove('a.txt')).toBe('Remove a.txt');
    expect(f.rowLabel('a.txt', '3 B', 'Waiting')).toBe('a.txt, 3 B, Waiting');
    expect(f.rowLabel('a.txt', '3 B')).toBe('a.txt, 3 B');
  });

  test.each(['serverFiles', 'upload'] as const)('%s no longer has its own copies', (group) => {
    const own = strings[group] as Record<string, unknown>;
    for (const key of ['search', 'noMatch', 'fileCount', 'rowHint', 'remove', 'waiting', 'failed', 'percent', 'rowLabel']) {
      expect(own[key]).toBeUndefined();
    }
  });
});

describe('Part 5: text built in strings.ts, not joined in components', () => {
  test('Pairing reads the scan texts from strings.qrScan, not its own copies', () => {
    const own = strings.pairing as Record<string, unknown>;
    for (const key of Object.keys(strings.qrScan)) expect(own[key]).toBeUndefined();
  });

  test("GroupBox's soon label, unchanged", () => {
    expect(strings.ui.soonLabel('Storage')).toBe('Storage, Soon to come');
  });

  test("the StatusBar's screen-reader label, unchanged", () => {
    expect(strings.ui.statusBarLabel(['Connected', '3 files'])).toBe('Connected, 3 files');
    expect(strings.ui.statusBarLabel(['Connected'])).toBe('Connected');
  });

  test("the device ID's mask", () => {
    expect(strings.properties.idMask).toBe('***');
  });
});
