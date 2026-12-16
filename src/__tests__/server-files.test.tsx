// The Server files screen ("Server status", context/details/1070): the files this phone sent
// that the PC hasn't downloaded yet, from GET /files/sent, with search, an empty state,
// loading and failure looks, and Back to Home.
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { router } from 'expo-router';
import { BackHandler } from 'react-native';

import { ApiError, CloudflareRefusedError, UnreachableError } from '@/api/client';
import type { RenameFileData, SentFile } from '@/api/types';
import { mockSentFiles } from '@/lib/dev/mockSentFiles';
import { strings } from '@/constants/strings';
import { formatTime } from '@/lib/format';
import { checkConnection, type ConnectionResult } from '@/lib/homeCheck';
import { getSession } from '@/state/session';

// Landing runs start-up on mount; keep it pending so nothing calls the server.
jest.mock('@/lib/startup', () => ({ runStartup: jest.fn(() => new Promise(() => {})) }));
// The connection check (the status bar here, and Home as the Back target); tested in
// lib/homeCheck.test.ts. Each test may pick its result.
jest.mock('@/lib/homeCheck', () => ({ checkConnection: jest.fn() }));
const checkMock = jest.mocked(checkConnection);
// Testing-menu states need SHOW_TESTING_MENU (fixed at import; Jest has no APP_ENV).
// MIN_CHECKING_MS is 0 here, except where a test holds "Checking…".
let mockMinChecking = 0;
jest.mock('@/constants/config', () =>
  Object.defineProperties(
    { ...jest.requireActual('@/constants/config') },
    { SHOW_TESTING_MENU: { get: () => true }, MIN_CHECKING_MS: { get: () => mockMinChecking } },
  ),
);

// The routes are unit tested in api/files.test.ts; here each test decides its answer. The rename
// answers go through the real lib/renameFile.ts, so these tests throw the client's own errors.
const mockGetSentFiles = jest.fn<Promise<SentFile[]>, []>();
const mockRenameFile = jest.fn<Promise<RenameFileData>, [string, string]>();
jest.mock('@/api/files', () => ({
  getSentFiles: () => mockGetSentFiles(),
  renameFile: (fileId: string, fileName: string) => mockRenameFile(fileId, fileName),
}));

const s = strings.serverFiles;
const f = strings.ui.fileList;
const HIDDEN = { includeHiddenElements: true };
const NOW = new Date(2026, 10, 13, 18, 0);
const at = (date: Date) => Math.floor(date.getTime() / 1000);

const file = (file_id: string, file_name: string, size: number, created_at: number, status: SentFile['status'] = 'uploaded'): SentFile => ({
  file_id,
  file_name,
  size,
  status,
  receiver_name: 'DESKTOP-01',
  created_at,
});

const FILES: SentFile[] = [
  file('f-1', 'holiday-photo.jpg', 2.3 * 1024 ** 2, at(new Date(2026, 10, 13, 16, 12))),
  file('f-2', 'report-final.pdf', 845 * 1024, at(new Date(2026, 10, 13, 15, 58))),
  file('f-3', 'notes.txt', 2150, at(new Date(2026, 10, 12, 8, 0)), 'pending'),
];

/** Make the next loads wait until resolve() or reject() is called. */
function holdLoad() {
  let resolve: (files: SentFile[]) => void = () => {};
  let reject: (error: Error) => void = () => {};
  mockGetSentFiles.mockImplementation(() => new Promise((res, rej) => ((resolve = res), (reject = rej))));
  return {
    resolve: async (files: SentFile[]) => act(async () => resolve(files)),
    reject: async () => act(async () => reject(new Error('unreachable'))),
  };
}

async function open(query = '') {
  await renderRouter('./src/app', { initialUrl: `/server-files${query}` });
}

const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const search = async (text: string) => fireEvent.changeText(screen.getByLabelText(f.search), text);

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  mockMinChecking = 0;
  checkMock.mockReset().mockResolvedValue('paired');
  getSession().reset();
  mockGetSentFiles.mockReset().mockResolvedValue(FILES);
  mockRenameFile.mockReset();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('layout', () => {
  test('the banner GIF, the "Server status" window, the search field and Back', async () => {
    await open();
    expect(screen.getByTestId('server-files-gif', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText(s.title)).toBeTruthy();
    expect(screen.getByLabelText(f.search)).toBeTruthy();
    expect(screen.getByRole('button', { name: s.back })).toBeTruthy();
  });

  test('the search field is the shared SearchField', async () => {
    await open();
    expect(screen.getByTestId('server-files-search')).toBeTruthy();
    expect(screen.getByTestId('server-files-search-icon', HIDDEN)).toBeTruthy();
  });

  test('the taskbar shows here', async () => {
    await open();
    expect(screen.getByRole('button', { name: strings.taskbar.properties })).toBeTruthy();
  });
});

describe('loading the list', () => {
  test('loads once when the screen opens', async () => {
    await open();
    expect(mockGetSentFiles).toHaveBeenCalledTimes(1);
  });

  test('"Loading…" while it loads, then the files in the server\'s order', async () => {
    const load = holdLoad();
    await open();
    expect(screen.getByText(s.loading)).toBeTruthy();
    await load.resolve(FILES);
    expect(screen.queryByText(s.loading)).toBeNull();
    expect(screen.getAllByText(/\.(jpg|pdf|txt)$/).map((n) => n.props.children)).toEqual([
      'holiday-photo.jpg',
      'report-final.pdf',
      'notes.txt',
    ]);
  });

  test('each row: size, type, "Uploaded" + when, and the file status', async () => {
    await open();
    expect(screen.getByText('2.3 MB · JPG · Uploaded Today 4:12 PM · Uploaded')).toBeTruthy();
    expect(screen.getByText('2.1 KB · TXT · Uploaded Yesterday · Pending')).toBeTruthy();
  });

  test('no files: "No files on server"', async () => {
    mockGetSentFiles.mockResolvedValue([]);
    await open();
    expect(screen.getByText(s.empty)).toBeTruthy();
  });

  test('a failed load: "Can\'t reach your server" and Retry, which loads again', async () => {
    mockGetSentFiles.mockRejectedValueOnce(new Error('unreachable'));
    await open();
    expect(screen.getByText(s.loadError)).toBeTruthy();
    const load = holdLoad();
    await press(s.retry);
    expect(mockGetSentFiles).toHaveBeenCalledTimes(2);
    expect(screen.getByText(s.loading)).toBeTruthy();
    await load.resolve(FILES);
    expect(screen.getByText('holiday-photo.jpg')).toBeTruthy();
    expect(screen.queryByRole('button', { name: s.retry })).toBeNull();
  });

  test(`a Retry that fails again: "Can't reach your server" and Retry stay`, async () => {
    mockGetSentFiles.mockRejectedValue(new Error('unreachable'));
    await open();
    await press(s.retry);
    await act(async () => {});
    expect(mockGetSentFiles).toHaveBeenCalledTimes(2);
    expect(screen.getByText(s.loadError)).toBeTruthy();
    expect(screen.getByRole('button', { name: s.retry })).toBeTruthy();
  });

  test('no Retry while the list is fine', async () => {
    await open();
    expect(screen.queryByRole('button', { name: s.retry })).toBeNull();
  });
});

describe('status bar (as on Upload)', () => {
  const c = strings.connection;
  const status = () => screen.getByTestId('server-files-status');

  test('Connected with the green dot, the file count and the time', async () => {
    await open();
    expect(within(status()).getByText(c.connected)).toBeTruthy();
    expect(within(status()).getAllByTestId(/-dot-/, { includeHiddenElements: true })).toHaveLength(1);
    expect(within(status()).getByText(f.fileCount(3))).toBeTruthy();
    expect(within(status()).getByText(formatTime(NOW))).toBeTruthy();
    // The clock isn't announced each minute; the connection and count are (Part 4).
    expect(within(status()).getByLabelText(formatTime(NOW)).props.accessibilityLiveRegion).toBeUndefined();
  });

  test.each([
    ['unpaired', c.notConnected],
    ['serverError', c.serverError],
  ] as [ConnectionResult, string][])('%s → %s, no dot', async (result, text) => {
    checkMock.mockResolvedValue(result);
    await open();
    expect(within(status()).getByText(text)).toBeTruthy();
    expect(within(status()).queryAllByTestId(/-dot-/, { includeHiddenElements: true })).toHaveLength(0);
  });

  test('"Checking…" is held for MIN_CHECKING_MS', async () => {
    mockMinChecking = 800;
    await open();
    await act(async () => jest.advanceTimersByTimeAsync(799));
    expect(within(status()).getByText(c.checking)).toBeTruthy();
    await act(async () => jest.advanceTimersByTimeAsync(1));
    expect(within(status()).getByText(c.connected)).toBeTruthy();
  });

  test('no file count until the list has loaded', async () => {
    holdLoad();
    await open();
    expect(within(status()).queryByText(/files?$/)).toBeNull();
  });

  test('one file: "1 file"', async () => {
    mockGetSentFiles.mockResolvedValue(FILES.slice(0, 1));
    await open();
    expect(within(status()).getByText(f.fileCount(1))).toBeTruthy();
  });

  test('Retry checks the connection again too', async () => {
    mockGetSentFiles.mockRejectedValueOnce(new Error('unreachable'));
    checkMock.mockResolvedValueOnce('serverError');
    await open();
    expect(within(status()).getByText(c.serverError)).toBeTruthy();
    await press(s.retry);
    await act(async () => {});
    expect(checkMock).toHaveBeenCalledTimes(2);
    expect(within(status()).getByText(c.connected)).toBeTruthy();
  });

  test('a testing-menu state shows Connected without checking', async () => {
    await open('?state=files');
    expect(within(status()).getByText(c.connected)).toBeTruthy();
    expect(checkMock).not.toHaveBeenCalled();
  });
});

describe('search', () => {
  test('filters by name as you type, ignoring case on both sides', async () => {
    mockGetSentFiles.mockResolvedValue([...FILES, file('f-4', 'IMG_0042.jpg', 1024, at(NOW))]);
    await open();
    await search('PHOTO');
    expect(screen.getByText('holiday-photo.jpg')).toBeTruthy();
    expect(screen.queryByText('report-final.pdf')).toBeNull();
    await search('img');
    expect(screen.getByText('IMG_0042.jpg')).toBeTruthy();
    expect(screen.queryByText('holiday-photo.jpg')).toBeNull();
  });

  test('no match: `No files match "x"`', async () => {
    await open();
    await search('  zebra ');
    expect(screen.getByText(f.noMatch('zebra'))).toBeTruthy();
  });

  test('clearing the search shows every file again', async () => {
    await open();
    await search('photo');
    await search('');
    expect(screen.getByText('notes.txt')).toBeTruthy();
  });
});

describe('leaving', () => {
  test('Back goes to Home', async () => {
    await open();
    await press(s.back);
    expect(screen).toHavePathname('/home');
  });

  test('the title bar ✕ goes to Home', async () => {
    await open();
    await press(strings.ui.titleBar.close);
    expect(screen).toHavePathname('/home');
  });
});

describe('testing-menu states', () => {
  test('?state=files shows a mock list without calling the server', async () => {
    await open('?state=files');
    expect(mockGetSentFiles).not.toHaveBeenCalled();
    expect(screen.queryByText(s.empty)).toBeNull();
    expect(screen.getAllByText(/ · /).length).toBeGreaterThan(1);
  });

  test('?state=empty shows "No files on server" without calling the server', async () => {
    await open('?state=empty');
    expect(mockGetSentFiles).not.toHaveBeenCalled();
    expect(screen.getByText(s.empty)).toBeTruthy();
  });
});

describe('rename popup', () => {
  const r = s.rename;
  const d = strings.ui.renameDialog;
  type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
  const BACK_EVENT = {} as Parameters<BackListener>[0];
  let backHandlers: BackListener[] = [];
  /** Android's Back: the newest listener first, as React Native does. */
  const pressBack = () =>
    act(async () => {
      [...backHandlers].reverse().some((handler) => handler(BACK_EVENT));
    });

  const row = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name.replace('.', '\\.')}, `) });
  const popup = () => screen.queryByText(d.title);
  const field = () => screen.getByLabelText(d.label);
  const hidden = () => screen.getByTestId('server-files-content', { includeHiddenElements: true }).props.importantForAccessibility;

  beforeEach(() => {
    backHandlers = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      backHandlers.push(handler);
      return {
        remove: () => {
          backHandlers = backHandlers.filter((h) => h !== handler);
        },
      };
    });
  });
  afterEach(() => jest.restoreAllMocks());

  test('no popup until a file is tapped', async () => {
    await open();
    expect(popup()).toBeNull();
  });

  test('tapping a file opens the popup with its name, without the extension', async () => {
    await open();
    await fireEvent.press(row('report-final.pdf'));
    expect(popup()).toBeTruthy();
    expect(field().props.value).toBe('report-final');
    expect(screen.getByText('.pdf')).toBeTruthy();
  });

  test('a pending file can be renamed too', async () => {
    await open();
    await fireEvent.press(row('notes.txt'));
    expect(field().props.value).toBe('notes');
  });

  test('while it is open, the screen behind is hidden from screen readers', async () => {
    await open();
    expect(hidden()).toBe('auto');
    await fireEvent.press(row('notes.txt'));
    expect(hidden()).toBe('no-hide-descendants');
  });

  test('Cancel closes it and the list is unchanged', async () => {
    await open();
    await fireEvent.press(row('holiday-photo.jpg'));
    await fireEvent.changeText(field(), 'summer');
    await press(d.cancel);
    expect(popup()).toBeNull();
    expect(screen.getByText('holiday-photo.jpg')).toBeTruthy();
    expect(hidden()).toBe('auto');
  });

  test("Android's Back closes the popup, not the screen", async () => {
    await open();
    await fireEvent.press(row('holiday-photo.jpg'));
    await pressBack();
    expect(popup()).toBeNull();
    expect(screen).toHavePathname('/server-files');
  });

  test('the popup listens for Back only while it is open', async () => {
    await open();
    const before = backHandlers.length;
    await fireEvent.press(row('holiday-photo.jpg'));
    expect(backHandlers).toHaveLength(before + 1);
    await press(d.cancel);
    expect(backHandlers).toHaveLength(before);
  });

  describe('renaming on the server', () => {
    /** Make the next rename wait until answer() or fail() is called. */
    function holdRename() {
      let resolve: (data: RenameFileData) => void = () => {};
      let reject: (error: Error) => void = () => {};
      mockRenameFile.mockImplementation(() => new Promise((res, rej) => ((resolve = res), (reject = rej))));
      return {
        answer: async (fileName: string) => act(async () => resolve({ file_id: 'f-1', file_name: fileName })),
        fail: async (error: Error) => act(async () => reject(error)),
      };
    }
    /** Open the popup on holiday-photo.jpg, type a new name and press OK. */
    async function renameHoliday(stem = 'summer') {
      await open();
      await fireEvent.press(row('holiday-photo.jpg'));
      await fireEvent.changeText(field(), stem);
      await press(r.ok);
    }
    const notice = () => screen.queryByTestId('rename-notice');

    test('OK sends the file id and the new name without the extension, once', async () => {
      holdRename();
      await renameHoliday('  summer ');
      expect(mockRenameFile).toHaveBeenCalledTimes(1);
      expect(mockRenameFile).toHaveBeenCalledWith('f-1', 'summer');
    });

    test('until the server answers: "Renaming…", the field off, and OK sends nothing more', async () => {
      holdRename();
      await renameHoliday();
      expect(screen.getByText(d.busy)).toBeTruthy();
      expect(field().props.editable).toBe(false);
      await press(r.ok);
      expect(mockRenameFile).toHaveBeenCalledTimes(1);
    });

    test('until the server answers, Cancel and Back do not close the popup', async () => {
      holdRename();
      await renameHoliday();
      await press(d.cancel);
      await pressBack();
      expect(popup()).toBeTruthy();
    });

    test("200: the popup closes and the row shows the server's name, in the same place", async () => {
      const rename = holdRename();
      await renameHoliday();
      await rename.answer('summer.jpg');
      expect(popup()).toBeNull();
      expect(hidden()).toBe('auto');
      expect(screen.queryByText('holiday-photo.jpg')).toBeNull();
      const names = within(screen.getByTestId('server-files-list')).getAllByText(/\.(jpg|pdf|txt)$/);
      expect(names.map((n) => n.props.children)).toEqual(['summer.jpg', 'report-final.pdf', 'notes.txt']);
      expect(mockGetSentFiles).toHaveBeenCalledTimes(1);
    });

    test('200: the search finds the file by its new name', async () => {
      const rename = holdRename();
      await renameHoliday();
      await rename.answer('summer.jpg');
      await search('summ');
      expect(screen.getByText('summer.jpg')).toBeTruthy();
    });

    test('400: the popup stays open with the error line and what was typed', async () => {
      const rename = holdRename();
      await renameHoliday();
      await rename.fail(new ApiError(400, 'File name must be 1-255 letters'));
      expect(popup()).toBeTruthy();
      expect(screen.getByText(r.badName)).toBeTruthy();
      expect(screen.queryByText(d.busy)).toBeNull();
      expect(field().props.value).toBe('summer');
    });

    test.each([
      [409, 'File can no longer be renamed', 'locked'],
      [404, 'File not found.', 'gone'],
    ] as const)('%i: the popup closes, an error Dialog says why, and the list reloads', async (status, detail, kind) => {
      const rename = holdRename();
      await renameHoliday();
      await rename.fail(new ApiError(status, detail));
      expect(popup()).toBeNull();
      expect(within(notice()!).getByText(r[kind])).toBeTruthy();
      expect(mockGetSentFiles).toHaveBeenCalledTimes(2);
    });

    test('the Dialog: OK closes it; while open the screen is hidden and Back closes it', async () => {
      const rename = holdRename();
      await renameHoliday();
      await rename.fail(new ApiError(409, 'File can no longer be renamed'));
      expect(hidden()).toBe('no-hide-descendants');
      await pressBack();
      expect(notice()).toBeNull();
      expect(hidden()).toBe('auto');
      expect(screen).toHavePathname('/server-files');
    });

    test('the Dialog closes on its OK button', async () => {
      const rename = holdRename();
      await renameHoliday();
      await rename.fail(new ApiError(404, 'File not found.'));
      await fireEvent.press(within(notice()!).getByRole('button', { name: r.ok }));
      expect(notice()).toBeNull();
    });

    test.each([
      ['no connection', new UnreachableError(), r.unreachable],
      ['401', new ApiError(401, 'Not authenticated'), r.rejected(401)],
      ['403', new ApiError(403, 'Unauthorized.'), r.rejected(403)],
      ['a Cloudflare refusal', new CloudflareRefusedError(403), strings.serverAccess.refused],
    ])('%s: the popup stays open with an error line, keeps the name, and OK tries again', async (_label, error, line) => {
      const rename = holdRename();
      await renameHoliday();
      await rename.fail(error);
      expect(screen.getByText(line)).toBeTruthy();
      expect(field().props.value).toBe('summer');
      expect(field().props.editable).toBe(true);
      await press(r.ok);
      expect(mockRenameFile).toHaveBeenCalledTimes(2);
    });

    test('an answer after the screen has closed changes nothing', async () => {
      const rename = holdRename();
      await renameHoliday();
      await act(async () => router.dismissTo('/home'));
      expect(screen).toHavePathname('/home');
      // A 409 would close the popup, open the Dialog and reload the list: none of that happens.
      await rename.fail(new ApiError(409, 'File can no longer be renamed'));
      expect(screen.queryByTestId('rename-notice')).toBeNull();
      expect(mockGetSentFiles).toHaveBeenCalledTimes(1);
    });

    test('in a testing-menu state, OK closes the popup without calling the server', async () => {
      await open('?state=renameOpen');
      await fireEvent.changeText(field(), 'summer');
      await press(r.ok);
      expect(popup()).toBeNull();
      expect(mockRenameFile).not.toHaveBeenCalled();
    });

    // Another screen on top of Server status (2010, Dialog notes): Back is that screen's, and
    // leaving closes the popups; a rename already sent still lands in the list.
    describe('with another screen on top', () => {
      const taskbarButton = () => screen.getByRole('button', { name: strings.taskbar.properties, ...HIDDEN });
      const taskbarHidden = () => screen.getByTestId('taskbar', HIDDEN).props.importantForAccessibility;

      test('popup open, Properties on top: Back leaves Properties, and coming back the popup is closed', async () => {
        await open();
        await fireEvent.press(row('holiday-photo.jpg'));
        await act(async () => router.push('/properties'));
        await pressBack();
        expect(screen).toHavePathname('/server-files');
        expect(popup()).toBeNull();
        expect(hidden()).toBe('auto');
      });

      test('the error Dialog closes too when another screen opens on top', async () => {
        const rename = holdRename();
        await renameHoliday();
        await rename.fail(new ApiError(404, 'File not found.'));
        expect(notice()).toBeTruthy();
        await act(async () => router.push('/properties'));
        await pressBack();
        expect(screen).toHavePathname('/server-files');
        expect(notice()).toBeNull();
      });

      test('a rename sent before leaving still updates the list, and opens nothing', async () => {
        const rename = holdRename();
        await renameHoliday();
        await act(async () => router.push('/properties'));
        await rename.answer('summer.jpg');
        await pressBack();
        expect(screen).toHavePathname('/server-files');
        expect(popup()).toBeNull();
        expect(screen.getByText('summer.jpg')).toBeTruthy();
      });

      test('a refused name answered after leaving opens nothing', async () => {
        const rename = holdRename();
        await renameHoliday();
        await act(async () => router.push('/properties'));
        await rename.fail(new ApiError(400, 'File name must be 1-255 letters'));
        await pressBack();
        expect(popup()).toBeNull();
        expect(notice()).toBeNull();
      });

      test("a 404 answered after leaving opens no Dialog", async () => {
        const rename = holdRename();
        await renameHoliday();
        await act(async () => router.push('/properties'));
        await rename.fail(new ApiError(404, 'File not found.'));
        await pressBack();
        expect(notice()).toBeNull();
      });

      // Leave while renaming, come back and open another file before the first answer comes.
      async function leaveAndOpenAnother() {
        const rename = holdRename();
        await renameHoliday();
        await act(async () => router.push('/properties'));
        await pressBack();
        await fireEvent.press(row('report-final.pdf'));
        return rename;
      }

      test("a late 200 updates the list but leaves the other file's popup open", async () => {
        const rename = await leaveAndOpenAnother();
        await rename.answer('summer.jpg');
        expect(popup()).toBeTruthy();
        expect(field().props.value).toBe('report-final');
        expect(screen.getByText('summer.jpg', HIDDEN)).toBeTruthy();
      });

      test("a late refusal leaves the other file's popup as it was", async () => {
        const rename = await leaveAndOpenAnother();
        await rename.fail(new ApiError(400, 'File name must be 1-255 letters'));
        expect(field().props.value).toBe('report-final');
        expect(screen.queryByText(r.badName)).toBeNull();
      });

      test('a late 404 opens no Dialog over the other popup', async () => {
        const rename = await leaveAndOpenAnother();
        await rename.fail(new ApiError(404, 'File not found.'));
        expect(notice()).toBeNull();
        expect(field().props.value).toBe('report-final');
      });

      test('while a popup is open the Taskbar button is off and hidden from screen readers', async () => {
        await open();
        expect(taskbarButton().props.accessibilityState).toMatchObject({ disabled: false });
        expect(taskbarHidden()).toBe('auto');
        await fireEvent.press(row('holiday-photo.jpg'));
        expect(taskbarButton().props.accessibilityState).toMatchObject({ disabled: true });
        expect(taskbarHidden()).toBe('no-hide-descendants');
        await press(d.cancel);
        expect(taskbarButton().props.accessibilityState).toMatchObject({ disabled: false });
        expect(taskbarHidden()).toBe('auto');
      });
    });
  });

  describe('testing-menu looks (mock list, popup on its first file)', () => {
    const first = () => mockSentFiles(NOW)[0].file_name;

    test('?state=renameOpen', async () => {
      await open('?state=renameOpen');
      expect(mockGetSentFiles).not.toHaveBeenCalled();
      expect(popup()).toBeTruthy();
      expect(field().props.value).toBe(first().slice(0, first().lastIndexOf('.')));
      expect(screen.queryByText(d.busy)).toBeNull();
    });

    test('?state=renameBusy: "Renaming…", and Back does not close it', async () => {
      await open('?state=renameBusy');
      expect(screen.getByText(d.busy)).toBeTruthy();
      expect(field().props.editable).toBe(false);
      await pressBack();
      expect(popup()).toBeTruthy();
    });

    test('?state=renameError: the error line under the field', async () => {
      await open('?state=renameError');
      expect(screen.getByText(r.badName)).toBeTruthy();
    });
  });
});
