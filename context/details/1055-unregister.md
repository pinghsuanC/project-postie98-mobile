# 1055: Unregister (Delete registry from server)

Accepted, implemented · 2026-12-13 · updated 2026-12-16 (Cloudflare refusal: `refused`, 1100) · Part of [1000 App](1000-app.md)

The phone removes itself from the server and forgets everything it stored, then starts over
at Server config ([1100](1100-server-config.md)). It replaces the disabled
**Delete registry from server** button on Properties ([1110](1110-properties.md)).
Screenshots (from a phone): `context/prototypes/properties/properties-delete-confirm.png` (the
confirm) and `properties-delete-files-waiting.png` (the 409 error).

## The route

`POST /auth/unregister` (server `API.md`, `docs/auth.md` "Unregister"): protected, no body.

- **200** `{ device_id }`: the device is `revoked` on the server (row kept, fingerprint and
  public key wiped), its sessions and pairings revoked, its pending pairing requests rejected.
  The old session token stops working at once.
- **409** `"Device has files that are not downloaded yet"`: refused, nothing changed. Any
  file the phone sent or receives that is still `pending` or `uploaded` blocks it, on
  purpose: the device stays registered until every file is `downloaded` or `deleted`.
- **401** no or unknown session · **403** the device is already revoked.

## Flow

```
Properties: Delete registry from server (enabled only when the phone has a device_id)
 └─ confirm Dialog, kind "warning": "Delete registry"  [Yes] [No]
     ├─ No / ✕ / Android Back → closes, nothing happens
     └─ Yes → Yes and No disabled (no progress bar) → POST /auth/unregister
         ├─ 200, or 403 (already revoked) → forget everything (below)
         │                                  → server config, the only screen left
         ├─ 409 (refused: files still waiting) → error Dialog "try again later";
         │                                       nothing forgotten, OK → Properties
         ├─ unreachable (network, timeout, 5xx) → error Dialog; nothing forgotten
         ├─ Cloudflare refused (1100) → error Dialog "turned this phone away"; nothing forgotten
         └─ any other error (401, 422) → error Dialog with code / details; nothing forgotten
            (a 401 first logs in again, 1010; if that fails, the app goes back to Landing)
```

- **Confirm text:** heading "Delete registry", message "Delete this phone from the server?
  It forgets this phone, its key and the server code, and you'll need to scan the server code
  again." Buttons Yes (primary) and No (secondary, also the ✕). It is the first use of the
  `warning` kind of `Dialog` (2010), which shows the `warning` Icon.
- **Refused (409):** the server keeps the phone registered while any file it sent or receives
  is `pending` or `uploaded`. The error popup says the phone still has files the PC hasn't
  downloaded and asks the user to try again later. The phone stays exactly as it was.
- **403** means the server already revoked the phone, so it can never log in again: the phone
  forgets everything as on 200 rather than being stuck.
- Nothing on the phone is deleted on any other answer, so a failed call never leaves a phone
  that the server still knows but that can't log in any more.

Decided with the user, 2026-12-13.

## Forget everything

One function, `forgetEverything()` in `lib/unregister.ts` (storage calls stay in
`lib/storage.ts`):

| What | How |
|---|---|
| `device_id`, user name, device name, private key | `clearDevice()` |
| Cloudflare Access client id + access key | `clearCloudflareAccess()`, and `setCloudflareAccess(null)` so `api/apiHeaders.ts` drops its in-memory copy |
| Session (token, identity, `pairedWith`, upload queue, …) | session `reset()` |
| "Server config done this launch" flag (`lib/serverConfig.ts`) | `resetServerConfigDone()`, so Landing asks for the server code again |

Unlike a 404 at start-up (1010), which keeps the Cloudflare values because they belong to the
tunnel, unregister clears them too: the user asked to delete the registry, and the phone then
starts exactly as a new one does, at the server-config scan.

The private key is deleted with the device (1010): the server's revoked row no longer holds
the public key, so the same key could register again, but a fresh key is cleaner
(`API.md`).

## As built (2026-12-13)

- `api/auth.ts` `unregisterDevice()`: `POST /auth/unregister` with the Bearer token and no
  body; returns `device_id`.
- `lib/unregister.ts` `unregisterPhone()` never throws and returns `done` · `filesWaiting` ·
  `unreachable` · `refused` · `rejected` (status, detail), the same shape as Register's outcome
  (1050), sorted by `classifyError()` (1100).
  "Already revoked" is the **server's** 403 only: `api/client.ts` reports a 401 / 403 without
  the server's JSON `detail` as `CloudflareRefusedError` (1100), and that one is `refused`
  (the shared "turned this phone away" message since 2026-12-16; `rejected` before), so a
  Cloudflare refusal never wipes the phone. A 5xx or no answer is `unreachable`.
- `forgetEverything()` clears storage with `Promise.allSettled`: after the server has let the
  phone go, a failing secure-store delete doesn't stop the rest. If one does fail, the next
  start-up finds a `device_id` the server revoked, its challenge gets 403, and Landing goes to
  Register.
- **Navigation:** done resets the whole history to `update-server-config` with
  `useResetHistory()` (`lib/useResetHistory.ts`, the DEV button's reset, 1020), not
  `router.replace`. `replace` only swaps Properties, so the Home that opened it would stay in
  the `(taskbar)` stack underneath, and Android Back from Register (reached after the scan and
  Landing, all by `replace`) would land on it with an empty session. Found in review.
- Properties holds the popup in `useUnregisterDialog()`: `confirm` (with `sending`) or one of
  the failed outcomes. While a popup is open the screen's `ScrollView` is hidden from
  TalkBack and Android Back closes it (does nothing while sending). The popups' testID is
  `unregister-dialog`.
- `Dialog` gained `kind="warning"` and `disabled` (2010).
- Text: `strings.properties.unregister`.
- No testing-menu looks: the popups only show after a press, and the tests cover them.
