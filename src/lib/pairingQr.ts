// Reading the PC's pairing QR code (context/details/1080). The QR holds JSON
// `{ "pairing_token": "..." }`. Any other key (an older `server_url`, say) is ignored: the app
// only talks to its own server.

/** The pairing code in a scanned QR's text, or null when it isn't a pairing QR code. */
export function pairingTokenFrom(text: string): string | null {
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return null;
  const token = (payload as Record<string, unknown>).pairing_token;
  return typeof token === 'string' && token.trim() !== '' ? token : null;
}
