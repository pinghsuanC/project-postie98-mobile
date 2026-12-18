# 1100: Server config

Part of [1000 App](1000-app.md)

The deployed server sits behind a **Cloudflare Access** tunnel: Cloudflare answers every
request (`/health` and `/auth/*` included) before the server does, unless it carries a
service token. The phone gets that token from a QR code on the PC, made for this alone,
on the screen `/update-server-config`, which comes **before Landing**.

The token is kept only in `expo-secure-store`, never in `.env`: every `EXPO_PUBLIC_*` value
is built into the JavaScript bundle (readable in the APK, served by Metro in dev, uploaded by
`eas update`).

## The server-config QR code

The desktop shows it as JSON, apart from the pairing QR code:

```json
{
  "cloudflare_client_id": "<service token client id> | null",
  "cloudflare_access_key": "<service token client secret> | null"
}
```

- Both non-blank strings: a tunnel, with those values.
- Both `null` (a PC without the env set): no tunnel, **only on local**
  (`CLOUDFLARE_ACCESS_REQUIRED` off); anywhere else it isn't a server-config code.
- Anything else (not JSON, not an object, a pairing code, one value missing, blank or not a
  string, one null) isn't a server-config code.

## When the screen shows

Landing replaces itself with this screen, with no popup, when:

1. no `device_id` is stored (a new phone, or one the server forgot);
2. no Cloudflare values are stored and `CLOUDFLARE_ACCESS_REQUIRED` (`APP_ENV` isn't `local`:
   on local the phone talks to uvicorn directly);
3. Cloudflare refused a start-up call: the `GET /health` every start-up runs first, or
   challenge / verify / `/auth/me` after it.

Conditions 1 and 2 don't apply once the config was done in this launch; condition 3 always
does. "Done in this launch" is a memory-only flag (`lib/serverConfig.ts`), not in the session
store, whose `reset()` start-up calls when the server forgot the phone: without the flag a
new phone would come straight back here after its scan, still having no `device_id`.

It also shows after Delete registry from server ([1055](1055-unregister.md)), with the
device, the Cloudflare values and the flag all cleared.

## A refusal after start-up

Only start-up navigates here. A refusal on any later screen stays on that screen, and the
next launch's `/health` brings the phone here (decided 2026-11-22).

Every flow sorts a failure the same way, through `classifyError()` (`lib/serverError.ts`,
decided 2026-12-16): `unreachable` (no answer, timeout, 5xx, no server URL, storage),
`cloudflare` (a Cloudflare refusal, below) or `status` (the server's own answer).
Register, Unregister, a rename and Home's check show a refusal as one message,
`strings.serverAccess.refused`, which tells the user to reopen the app to scan the code
again; the status bars and Properties' Status show it as refused. Upload's send and
Pairing step 2 still show their
own failure (a failed send, the claim error). This record owns that rule; the screen records
link here.

## The screen

The shared QR scan, as on Pairing step 1 ([1080](1080-pairing.md): the same permission
order, camera and errors), with its own text. The ✕ is drawn but off, and Android Back on
the start look does nothing (`holdBack`): the app can't start without a working server.
Back still closes the camera and popups. While the check runs, Back does nothing too.

After a valid scan, the checking look holds at least `MIN_CHECKING_MS`, and `GET /health`
runs with the **scanned** values, not the stored ones:

- ok → save (tunnel) or clear (no tunnel) the values, hand them to the API client, mark
  the config done, then Landing;
- refused, unreachable (any other failed check), or the server answered but secure
  storage failed → each its own error.

A failed check saves nothing, so a bad scan never replaces values that work. OK on the error
goes back to the start look, ready to scan again.

## The API client

- **`api/apiHeaders.ts` is the one place that builds the headers**, like the desktop's
  `api_session.py`. It adds `CF-Access-Client-Id` / `CF-Access-Client-Secret` only when the
  URL's origin (scheme, host and port, lower-cased, default port filled in) equals the API
  base URL's. It compares origins, not a prefix, so `<api host>.attacker.com`, a URL with
  user info (`<api host>@attacker.com`) or another port never matches. Any other host (R2,
  a public API added later) gets nothing. The origin is parsed by hand because React
  Native's `URL` doesn't reliably give the scheme and host.
- Every request through `api/client.ts`, public and protected, goes through it. The R2
  upload (`api/upload.ts`) doesn't use the client and never gets them.
- **A Cloudflare refusal** (`CloudflareRefusedError`, an `ApiError` subclass, so code that
  only knows `ApiError` treats it as before): a 401 / 403 whose body isn't our JSON `detail`
  (the server's own errors always have one), or a response from Access's login page
  (`*.cloudflareaccess.com`, after a redirect). A non-JSON 5xx (e.g. a tunnel that's down)
  is not a refusal.
- Never logged, shown or put in an error: the client id and the access key.
