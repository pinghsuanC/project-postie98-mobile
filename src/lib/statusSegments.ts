// The status bar's segments (2010 StatusBar): Upload (1090) and Server status (1070) show the
// connection, then a second text (the file count, or "Sending x of y…"); Properties (1110)
// shows the server's status from the same segment. The clock is StatusBar's own `time`.
import { strings } from '@/constants/strings';
import type { Connection } from '@/lib/useConnection';

/** One `|`-separated piece of a StatusBar; `dot` adds the green "connected" dot. */
export type StatusSegment = { text: string; dot?: boolean };

const c = strings.connection;
const TEXT: Record<Connection, string> = {
  checking: c.checking,
  paired: c.connected,
  unpaired: c.notConnected,
  serverError: c.serverError,
  refused: c.refused,
};

/** The connection segment: its text, and the green dot when connected. */
export function connectionSegment(connection: Connection): StatusSegment {
  return { text: TEXT[connection], dot: connection === 'paired' };
}

/** The connection, then `text` when there is one. */
export function statusSegments(connection: Connection, text?: string | null): StatusSegment[] {
  return text ? [connectionSegment(connection), { text }] : [connectionSegment(connection)];
}
