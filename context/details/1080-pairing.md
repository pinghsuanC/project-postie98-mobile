# 1080: Pairing

Part of [1000 App](1000-app.md)

Pairing connects this phone to the user's PC: the PC shows a QR code holding a pairing code,
the phone scans it and claims it on the server (`POST /pairing-request/claim`), which pairs
the two. Step 1 scans, step 2 claims. Prototypes: `context/prototypes/pairing/`. Components
are in [2010](2010-components.md).

## Step 1 (`/pairing/scan`): the shared QR scan

Step 1 is a thin screen around `QrScanStep` (`components/pairing/`, 2010 Layers), which the server config
([1100](1100-server-config.md)) uses too. This record owns the scan's rules: the looks,
permission order and errors below are that component's. Step 1 gives it Pairing's text, its
✕, and what a scanned code does.

Looks: the start look (Open camera), the camera note, the camera, and the error. The note
and the error are popups over the start look, which is hidden from TalkBack while one is
open; Android Back closes the note, the error or the camera.

### Camera permission order

Open camera reads the permission **as it is now**, so turning the camera on in Settings and
coming back works without leaving step 1. What happens (decided 2026-11-19):

| Permission | Open camera |
|---|---|
| still loading | nothing (press again) |
| granted | the camera, straight away |
| never asked | our camera note first; Continue asks Android |
| refused before, blocked or not | asks Android straight away, no note (the user has read it) |

Our note always comes before Android's **first** prompt, so the user knows why the camera
is asked for.

Asking Android: granted → the camera; refused, or the request fails → the error; refused and
blocked (Android stops asking after the second "Don't allow") → the Settings error.

- **A permission that reads as blocked is still asked once.** When it really is blocked,
  Android answers at once without a prompt, and the reading can be out of date. Found on a
  phone on 2026-11-19: with the camera set back to Allow in Settings, the app still read
  "blocked" in Expo Go (most likely Expo Go's own per-project record, kept on top of
  Android's), so only the request could clear it.
- **Settings error:** once blocked, no app can show Android's prompt again; only the
  settings page can turn the camera back on. So this error has **Open settings** (the
  default button: closes the error and opens this app's settings page) besides OK.

### Layout gotchas

- **Background:** the Pairing Stack (`pairing/_layout.tsx`) gives its screens
  `contentStyle` with the desktop colour, like the root and taskbar Stacks: a nested Stack
  has its own screen containers, which showed Android's light grey around both steps until
  2026-11-19.
- **Open camera's width:** it has a set width, `sizes.pairingCameraButton` (170, as in the
  prototype). Left to size itself in the centred row, the large button with its camera icon
  stretched down past the bottom of the screen on Android (Expo Go, RN 0.88,
  react-native-svg 15.16; found on the emulator 2026-11-19), pushing the balloon off the top.
  Without the icon it laid out right; pinning the icon's size or removing the icon gap did
  not help. Home's large button, which stretches to its window's width, never had it. See
  the Button note in 2010.

### Reading the code

- **Scan once:** the camera fires its barcode callback many times a second, so only the
  **first** QR result with text per mount counts (`useQrScan`). Reopening the camera mounts
  a new one, which reads a new code.
- **The QR format:** JSON `{ "pairing_token": "..." }`, as the desktop prints it. Anything
  else (not JSON, not an object, no or a blank token) isn't a pairing code and shows the
  error. Any other key is ignored, `server_url` included: the app only talks to its own
  server (`EXPO_PUBLIC_API_BASE_URL`).
- **The code is never a route param**, a log line or on screen. Routes are deep links too: a
  link to `/pairing/wait?token=…` could make the phone claim someone else's PC. It passes
  through the session (memory only), and step 2 takes it out as it starts.
- Step 1 says the code is valid for 3 minutes: the server keeps a pairing request 180 s.

## Step 2 (`/pairing/wait`)

- When it opens it takes the code out of the session and claims it once (a ref keeps a
  re-run effect from claiming twice). Opened with no code (e.g. from the testing menu or a
  link): the error at once, no call.
- **The waiting look stays at least 2 s** (`MIN_PAIRING_WAIT_MS`, as Home holds
  "Checking…"), for success and failure alike: a fast claim made step 2 flash by (decided
  2026-11-19). A slower claim isn't held longer.
- **Paired:** `pairedWith` is set from `paired_with`, then back to the Home under Pairing
  (or Home when there is none). That Home checked before pairing and found no PC; the
  shared connection check shows it as Connected ([1060](1060-home.md)).
- **Any failure** (404 invalid / expired / used code, 409 this phone or that PC already
  paired, 401, 403, 5xx, no answer): one message, the prototype's (decided 2026-11-19). Its
  Back returns to step 1, where Open camera reads a new code; Android Back does the same.
- **Left before the answer** (decided 2026-12-16): Back still leaves step 2 while the claim
  waits (not held). The claim isn't cancelled: paired, `pairedWith` is still set, silently,
  and the app stays where you are (Home shows Connected when you get there); failed, nothing
  is shown.

## Setup

`expo-camera` (in Expo Go). Its config plugin in `app.json` has `recordAudioAndroid: false`:
the app never records audio. Android's `CAMERA` permission is added by the plugin.

Jest uses the root `__mocks__/expo-camera.tsx`. Tests import it through `expo-camera` (cast
to the mock's type), not by its path, so they get the same module instance as the screen.
