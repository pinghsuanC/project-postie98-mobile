import { strings } from '@/constants/strings';
import { connectionSegment, statusSegments } from '@/lib/statusSegments';

const c = strings.connection;

test.each([
  ['checking', c.checking, false],
  ['paired', c.connected, true],
  ['unpaired', c.notConnected, false],
  ['serverError', c.serverError, false],
  ['refused', c.refused, false],
] as const)('the connection segment for %s: %s, green dot %s', (connection, text, dot) => {
  expect(connectionSegment(connection)).toEqual({ text, dot });
});

describe('statusSegments', () => {
  test('the connection alone when there is no second text', () => {
    expect(statusSegments('checking', null)).toEqual([{ text: c.checking, dot: false }]);
    expect(statusSegments('checking')).toEqual([{ text: c.checking, dot: false }]);
  });

  test('the connection, then the text', () => {
    expect(statusSegments('paired', '3 files')).toEqual([{ text: c.connected, dot: true }, { text: '3 files' }]);
  });
});
