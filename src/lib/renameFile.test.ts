// Renaming a file on the server (context/details/1070, Rename): POST /files/rename-file through
// the real API client, with fetch mocked. Each answer becomes an outcome; it never throws.
import { renameServerFile } from '@/lib/renameFile';
import { getSession } from '@/state/session';

jest.mock('@/constants/config', () => ({
  ...jest.requireActual('@/constants/config'),
  apiBaseUrl: () => 'http://server.test:8000',
}));

const fetchMock = jest.fn();
globalThis.fetch = fetchMock as unknown as typeof fetch;

function respond(status: number, body: unknown) {
  fetchMock.mockResolvedValueOnce({ ok: status >= 200 && status < 300, status, json: async () => body });
}

const FILE_ID = '5f0c7a8e-aaaa-4bbb-8ccc-9ddddeeeefff';

beforeEach(() => {
  fetchMock.mockReset();
  getSession().reset();
  getSession().setToken('secret-token');
});

test('sends the id and the stem it was given', async () => {
  respond(200, { message: 'File renamed.', data: { file_id: FILE_ID, file_name: 'holiday.png' } });
  await renameServerFile(FILE_ID, 'holiday');
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ file_id: FILE_ID, file_name: 'holiday' });
});

test("200: done, with the server's full name (its extension, lower-cased)", async () => {
  respond(200, { message: 'File renamed.', data: { file_id: FILE_ID, file_name: 'holiday.png' } });
  expect(await renameServerFile(FILE_ID, 'holiday')).toEqual({ kind: 'done', fileName: 'holiday.png' });
});

test.each([
  [400, "File name must be 1-255 letters, digits, spaces, '-' or '_', without extension", 'badName'],
  [404, 'File not found.', 'gone'],
  [409, 'File can no longer be renamed', 'locked'],
])('%i: %s → %s', async (status, detail, kind) => {
  respond(status, { detail });
  expect(await renameServerFile(FILE_ID, 'holiday')).toEqual({ kind });
});

test.each([401, 403])("%i from the server (with its detail): rejected, with the status", async (status) => {
  respond(status, { detail: 'Unauthorized.' });
  expect(await renameServerFile(FILE_ID, 'holiday')).toEqual({ kind: 'rejected', status });
});

test('422: rejected, with the status', async () => {
  respond(422, { detail: [{ loc: ['body', 'file_id'], msg: 'Input should be a valid UUID', type: 'uuid_parsing' }] });
  expect(await renameServerFile('not-a-uuid', 'holiday')).toEqual({ kind: 'rejected', status: 422 });
});

test.each([401, 403])('a Cloudflare Access refusal (a %i without our detail): refused, not a server answer', async (status) => {
  respond(status, {});
  expect(await renameServerFile(FILE_ID, 'holiday')).toEqual({ kind: 'refused' });
});

test('no answer: unreachable', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
  expect(await renameServerFile(FILE_ID, 'holiday')).toEqual({ kind: 'unreachable' });
});

test('5xx: unreachable', async () => {
  respond(503, { detail: 'down' });
  expect(await renameServerFile(FILE_ID, 'holiday')).toEqual({ kind: 'unreachable' });
});

test('an answer without the envelope: rejected, with its status', async () => {
  respond(200, { nope: true });
  expect(await renameServerFile(FILE_ID, 'holiday')).toEqual({ kind: 'rejected', status: 200 });
});
