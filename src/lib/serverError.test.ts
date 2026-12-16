// The one way every flow sorts a failed server call (context/details/1100, Part 4): no usable
// answer, Cloudflare Access turning the phone away, or the server's own status.
import { ApiError, CloudflareRefusedError, UnreachableError } from '@/api/client';
import { classifyError } from '@/lib/serverError';

describe('unreachable: no usable answer, so trying again may help', () => {
  it.each<[string, unknown]>([
    ['no answer (network, timeout)', new UnreachableError()],
    ['a 500', new ApiError(500, 'boom')],
    ['a 503 without a body', new ApiError(503, null)],
    ['no server URL (a plain Error)', new Error('EXPO_PUBLIC_API_BASE_URL is not set')],
    ['secure storage failing', new Error('keystore locked')],
    ['something that is not an Error', 'oops'],
  ])('%s', (_label, error) => {
    expect(classifyError(error)).toEqual({ kind: 'unreachable' });
  });
});

describe('cloudflare: Access turned the phone away before the server saw it', () => {
  it.each([401, 403])('a %i without the server detail', (status) => {
    expect(classifyError(new CloudflareRefusedError(status))).toEqual({ kind: 'cloudflare' });
  });

  it('even though it is also an ApiError', () => {
    const error = new CloudflareRefusedError(403);
    expect(error).toBeInstanceOf(ApiError);
    expect(classifyError(error).kind).toBe('cloudflare');
  });
});

describe("status: the server's own answer", () => {
  it.each([400, 401, 403, 404, 409])('a %i, with its detail as text', (status) => {
    expect(classifyError(new ApiError(status, `failed ${status}`))).toEqual({
      kind: 'status',
      status,
      detail: `failed ${status}`,
    });
  });

  it('a 422 list as "field: message" lines', () => {
    const error = new ApiError(422, [{ loc: ['body', 'file_id'], msg: 'Input should be a valid UUID', type: 'uuid_parsing' }]);
    expect(classifyError(error)).toEqual({ kind: 'status', status: 422, detail: 'file_id: Input should be a valid UUID' });
  });

  it('no detail → none', () => {
    expect(classifyError(new ApiError(404, null))).toEqual({ kind: 'status', status: 404 });
  });

  it('a 2xx without the envelope is kept as its status (each flow decides)', () => {
    expect(classifyError(new ApiError(200, null))).toEqual({ kind: 'status', status: 200 });
  });
});
