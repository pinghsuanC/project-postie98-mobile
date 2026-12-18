# 1050: Register

Part of [1000 App](1000-app.md)

The first-launch screen (`/register`): the user names themself and the phone, and the app
registers the phone with the server, saves it and logs in. Storage and session rules are in
[1010](1010-app-state.md); the components in [2010](2010-components.md).

## Form

- **Your name** is **local only**: saved on the phone, never sent to the server.
- **Device name** is sent to the server as `name`.
- Both fields are filtered on every change, before the 20-character limit
  (`NAME_MAX_LENGTH`): letters of any language, combining marks (`\p{M}`: accents typed
  separately, Indic vowel signs), digits, space, `-` and `_`; repeated spaces become one.
  The filter doesn't trim, so a space can be typed between words; submitting trims.
- **Both are required.** Empty after trimming → a red status line, user name first. No
  server call.

## Flow

```
fields + button disabled
stored private key? reuse it : make a key pair, save the private key
POST /auth/register { name: device name, platform: "android",
                      public_key: PEM, fingerprint: SHA-256 of Android ID }
 ├─ network, timeout, 5xx, no server URL, storage error ─→ unreachable dialog  (nothing saved)
 ├─ Cloudflare refused (1100) ────────────────────────────→ refused dialog (nothing saved)
 ├─ any 4xx (400, 409, 422) ─────────────────────────────→ server-error dialog (nothing saved)
 └─ device_id → save the device and names → session identity
     log in (shared with start-up): challenge → sign → verify → /auth/me
     ├─ any failure ─→ Landing, which logs in again (Welcome, Can't sign in or Retry)
     └─ "Registered!" → REGISTERED_REDIRECT_MS → Home
```

- **One registration at a time.** The screen sets a ref the moment it starts (cleared when a
  dialog closes), because the `busy` state only disables the button after the next render:
  two quick taps would otherwise make two keys on a first launch and could save one call's
  key with the other's `device_id`.
- **A failed log-in goes to Landing, not back to the form** (decided 2026-11-16). The
  device is saved and its key is on the server, so registering again would send the same
  key and get a 409.
- **A 409 is not retried** with a new key (decided 2026-11-15): it shows the server-error
  dialog. Some start-up paths still reach Register with the stored device and key (1010),
  where a revoked device whose key the server still holds would get 409 on every try (open
  question in `open-decisions.md`, Start-up).
- A key made before an error stays saved: the next press reuses it.

## Error dialogs

All are headed "Error" (decided 2026-11-16), with one OK button.

| Outcome | Shows |
|---|---|
| unreachable | the server couldn't be reached, nothing was registered |
| refused | the shared Cloudflare refusal message ([1100](1100-server-config.md)) |
| rejected | the server's status as the code and its detail as text (a 422 list becomes `field: message` lines) |

- Closing it re-enables the form and clears the status. The names typed stay.
- The Dialog sits outside the form's `ScrollView` so its overlay covers the whole screen.
- The status line has a minimum height (`sizes.statusLineHeight`) so the form doesn't jump,
  and is a polite live region so TalkBack reads each step.
