# 1010: App state and session

Accepted, implemented · updated 2026-11-16 (404 at start-up now forgets the phone) · updated 2026-11-19 (verify-challenge sends the fingerprint; its 404 forgets the phone too) · updated 2026-11-22 (the server config and `GET /health` come first, [1100](1100-server-config.md)) · updated 2026-11-29 (session table matches the store: who sets `pairedWith` and the quote, `pairingToken`, the upload send state) · updated 2026-12-13 (unregister: the server wipes the public key; the phone also forgets the Cloudflare values, [1055](1055-unregister.md)) · updated 2026-12-15 (`openPopups`, the popup-open flag for the Taskbar) · updated 2026-12-15 (logging in again after a 401, `sessionLost`) · updated 2026-12-16 (a verify-challenge 401 stays on Landing: Can't sign in, Retry) · Part of [1000 App](1000-app.md)

Register's own flow (form, register → save → log in, error dialogs) is in
[1050](1050-register.md).

Two places only: **storage** (survives closing the app) and the **session** (memory, one
global Zustand store, [1030](1030-session-store.md)). Screens never look things up
themselves: they read the session with `useSession(selector)`.

## Lives in storage

Everything is in `expo-secure-store` (an encrypted key-value store on the phone), read and
written only through `lib/storage.ts`. Storage keys are in `config.ts`.

| Item | Written | Notes |
|---|---|---|
| Private key | First launch (Register) | Only read to sign; **never copied into the session**, logged or sent |
| `device_id` | After `POST /auth/register` | Read once at start, copied into the session |
| User name | On Register | **Local only**: never sent to the server. May be missing (`null`). Read once at start, copied into the session |
| Device name | On Register | Sent to the server as `name` on register (`/auth/me` returns it). Read once at start, copied into the session |
| Cloudflare Access client id + access key | On the server config ([1100](1100-server-config.md)) | Read once at start into `api/apiHeaders.ts`'s memory (not the session). Never logged or shown. `clearDevice()` leaves them; unregister clears them ([1055](1055-unregister.md)) |

`getDevice()` returns `{ deviceId, userName, deviceName }`, or `null` when there's no
`device_id`. `saveDevice()` serves Register; `clearDevice()` serves unregister and a 404 at
start-up; deleting just the `device_id` serves the missing-key case below. There is **no** storage function for the
session token.

`clearDevice()` also deletes the **private key**. Unregister leaves the device's row on the
server as `revoked` but wipes its public key (server `API.md`, `POST /auth/unregister`), so
the same key could register again; a fresh key is still cleaner. A 404 at start-up clears
everything the same way (decided 2026-11-16), so Register always starts with a new key.
Unregister ([1055](1055-unregister.md)) also clears the Cloudflare values, the session and the
"server config done" flag, and goes to Server config.

## Lives in session

| Item | Set by | Notes |
|---|---|---|
| `deviceId`, `userName`, `deviceName` | Start-up | Copies of the stored values (`setIdentity`); `deviceName` then replaced by `/auth/me`'s `name` |
| Session token | Login (challenge → sign → verify) | **Never stored or logged**; every app start logs in again. `api/client.ts` reads it with `getSession()`; screens never pass it |
| `pairedWith` (`{ pcName, deviceId }`, or none) | Every connection check (`GET /devices/paired`, [1060](1060-home.md)): Home, Upload, Server status and Properties, through `useConnection`; and Pairing step 2 ([1080](1080-pairing.md)) | Not stored, so it can't go stale. Start-up leaves it `null`. `deviceId` is the upload's `receiver_id` |
| `pairingToken` | Pairing step 1 | The scanned code, from step 1 to step 2 only; step 2 clears it as it starts ([1080](1080-pairing.md)) |
| Daily quote | Home, when it opens and when the day changes | Home bubble. No server route: `quoteForDate()` picks from `assets/quotes.json` ([1060](1060-home.md)); the store starts with the first entry |
| GIF picks | Start-up, once (not built yet) | Added with its feature: [2040](2040-gifs.md) |
| Upload queue | Upload screen | Sent files leave the queue as soon as they're done (they're on the Server page). On leaving `/upload`, failed files are dropped; queued, waiting and sending files are kept. Not kept across app restarts |
| Upload send state (`uploadSending`, `uploadOutcome`) | A running send ([1090](1090-upload.md)) | Which send is running and how far it got; how the last one ended, until its popup closes |
| `sessionLost` | `api/client.ts`, when logging in again after a 401 fails (below) | The root layout goes back to Landing with no history and clears it |
| `openPopups` (the popup-open flag) | `usePopupBack` ([2010](2010-components.md)): +1 while a popup is open on the focused screen, −1 when it closes, the screen loses focus or unmounts | Above 0, the `(taskbar)` layout turns the Taskbar's Properties button off. A count rather than a boolean, so one screen's blur and the next one's focus can't undo each other whatever order they run in; never below 0 (a reset can zero it while a popup is still mounted) |

## Start-up (what Landing does)

Since 2026-11-22 two steps come first ([1100](1100-server-config.md)):

```
getDevice() + getCloudflareAccess() (read once; the values go to api/client.ts)
 ├─ not done this launch, and no device_id, or no values (not on local) → Server config
 └─ GET /health (with the values)
     ├─ Cloudflare refused ─────────────────────────→ Server config
     ├─ no answer, 503 ─────────────────────────────→ Server unreachable
     └─ ok → the order below (a Cloudflare refusal anywhere in it → Server config)
```

```
getDevice() → session (read once)
 ├─ no device_id ───────────────────────────────────→ Not registered → Register
 ├─ device_id, no private key → new key pair saved, device_id deleted
 │                                                  → Not registered → Register
 └─ device_id + key
     POST /auth/challenge
     ├─ 404 (server forgot this phone) → clearDevice() (device_id, names, key),
     │        session reset ────────────────────────→ Not registered → Register
     ├─ any other 4xx (403 revoked, 422, …) ────────→ Not registered → Register
     └─ challenge → sign → POST /auth/verify-challenge (+ fingerprint)
         ├─ 404 (server forgot this phone) → same as the challenge 404
         ├─ 401 (refused: fingerprint, challenge, signature)
         │        device and key kept ──────────────→ Can't sign in (Retry → start again)
         │        (Cloudflare's own 401, no JSON detail, is a refusal → Server config, 1100)
         ├─ any other 4xx (403, 422, …) ────────────→ Not registered → Register
         └─ token → setToken → GET /auth/me (checks the session)
             ├─ any 4xx ─────────────── clear token → Not registered → Register
             └─ name → session deviceName
                 └─ Welcome back → Home (which sets the quote and checks pairedWith)

On any call: network error, timeout, 5xx, or no server URL configured
                                                    → Server unreachable (Retry → start again)
```

- **Unreachable** = no usable answer from the server: a network error, timeout or 5xx on
  any call, or a missing `EXPO_PUBLIC_API_BASE_URL`. A 5xx is "unreachable" because
  registering again can't fix a broken server. Since 2026-11-22 start-up calls
  `GET /health` first (1100); its 503 is unreachable too.
- **A 404 on the challenge means the server forgot this phone** (e.g. its database was
  reset). Decided 2026-11-16, replacing the earlier "re-register once with the stored name
  and key": the phone forgets it too (`clearDevice()`: `device_id`, both names and the
  private key; session reset) and Landing shows Not registered → Register, where the user
  names it again and a new key is made. Only a 404 does this: a 403 (revoked), any other
  4xx, or a 5xx keeps the stored device. Since 2026-11-19 a 404 from
  `/auth/verify-challenge` is handled the same way: `logIn()` passes both calls' errors on
  and start-up catches any 404 from it.
- **verify-challenge sends the fingerprint** (server change, 2026-11-19): the same SHA-256
  hex of the Android ID sent to `/auth/register`. `answerChallenge()` in `lib/login.ts`
  computes it with `deviceFingerprint()`, so start-up and Register log in the same way. A
  mismatch is a plain 401, like any other failed verify.
- **A verify-challenge 401 stays on Landing** (decided 2026-12-16): Can't sign in, "If you keep
  having issues, please contact the database owner.", with Retry, and the stored device and key
  kept. Before, it went to Register, which resent the stored key and got 409 on every try (the
  server's `public_key` is unique): a dead end. The server answers 401 for every failed verify,
  so the phone can't tell a passing cause (an expired challenge: Retry works) from a lasting one
  (a changed fingerprint). A lasting one needs the server: the paired PC revoking the old
  device (🚧 `POST /devices/{device_id}/revoke`); until then the database owner removes it. A
  failed re-login mid-session (`sessionLost`, below) goes back to Landing, where a verify 401 ends here too.
- **Missing private key** with a `device_id`: the old identity can't sign any more, so make
  and save a new key, delete only the `device_id` (names stay), and go to Register.
- **`/auth/me` after login** confirms the new token works before Landing says Welcome,
  and gives the server's device `name`. That name goes into the session only; storage
  keeps the name typed on Register. A later 401 (the 24 h session ran out) logs in again on
  its own (below); a 403 (revoked) still surfaces on whichever protected call hits it.
- **Missing user name** is fine everywhere: the session holds `null` (so `setIdentity`
  takes nullable names) and Welcome uses its no-name message.
- **Popups:** "Welcome back <name>, redirecting.." when a user name is stored, otherwise
  "Welcome back, redirecting.." (two strings, nothing joined). The Welcome and Not
  registered popups stay **2 seconds**, then `router.replace(...)` so Back can't return to
  Landing. The delay is a `config.ts` value.
- The order lives in a pure `lib/startup.ts` that returns an outcome
  (`welcome` · `notRegistered` · `signInFailed` · `unreachable` · `serverConfig`); Landing only maps outcome
  → popup → redirect (`serverConfig`: straight to `/update-server-config`, no popup).

## Logging in again after a 401 (2026-12-15)

The server ends a session 24 h after login (since 2026-12-13): every protected route then
answers `401 "Invalid or expired session"`. Before this, the app kept the old token until it
was killed, so Home showed "Can't reach your server", uploads failed and a rename was refused.

- **Where:** `api/client.ts` `request()`, so every protected call is covered and screens do
  nothing of their own. It calls a **renewer** handed in with `setSessionRenewer()`:
  `lib/sessionRenewal.ts` `renewSession()`, installed by the root layout. `api/` never
  imports `lib/` (`lib/login.ts` already imports `api/`).
- **When:** only the **server's own 401** on an `auth: true` request, except
  `startSession()`'s `/auth/me` (start-up and Register): it checks a token issued a moment
  before, so a 401 there isn't an expired session. It passes `renew: false` and its 401 goes
  to start-up as in the diagram above (clear token → Register), never round Landing again. Not a 401 on a public
  route (challenge, verify, register, health), not a Cloudflare refusal (a 401 / 403 without
  the server's `detail`, 1100), not a 403, 404, 409, 5xx or no answer.
- **What:** `renewSession()` reads the stored device and key, runs `logIn()` (challenge →
  sign → verify with the fingerprint) and puts the new token in the session, memory only.
  No `/auth/me`: the repeated request checks the token. The request is then **sent once
  more**; its answer, or its own error, goes to the caller. A request that got a 401 is safe to
  repeat: the server checks the session before the route runs, so nothing changed.
- **One log-in at a time:** requests that get a 401 together wait for the same log-in. A
  request whose token was already replaced by the time its 401 came back is just repeated.
- **When it can't:** no stored device or key, any log-in error, or a 401 again on the
  repeated request (never a second log-in): `api/client.ts` clears the token, sets
  `sessionLost` and throws the first 401, so the caller fails as before. The root layout then
  resets the history to Landing, whose start-up decides (a 404 forgets the phone → Register,
  no answer → Retry, …). The Upload queue is kept.
- **Uploads:** only prepare and finish use the session, and they renew like any other call;
  the PUTs to R2 never carry it. A send whose session runs out mid-way carries on.

## Crypto

- Ed25519 with `@noble/ed25519`, with SHA-512 from `@noble/hashes`. Random bytes for the
  private key come from `expo-crypto` (Hermes has no `crypto.getRandomValues` of its own).
- Rules from CLAUDE.md "Crypto rules": PEM SubjectPublicKeyInfo public key, sign the
  challenge string's UTF-8 bytes exactly, base64 signature, fingerprint = SHA-256 hex of
  the Android ID (`expo-application`).
- Everything in `lib/crypto.ts`.

## Plan (tests first), in two features

**Part 1: foundations, no UI**

1. `npx expo install expo-secure-store expo-application expo-crypto @noble/ed25519 @noble/hashes`.
2. `constants/config.ts` (1020: `APP_ENV`, `API_BASE_URL`, paths, timeout, storage keys,
   redirect delay) and `.env.example`.
3. `lib/storage.ts`: `getDevice`, `saveDevice`, `clearDevice`, private key get/save.
4. `lib/crypto.ts`: key pair, PEM, sign, fingerprint.
5. `api/types.ts`, `api/client.ts` (base URL, envelope, auth header from the session,
   `ApiError`, unreachable error), `api/auth.ts` (challenge, verify, register).

**Part 2: Landing start-up**

6. `lib/startup.ts`: the order above.
7. Landing: popups, Retry, 2-second redirects, strings.
