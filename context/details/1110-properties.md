# 1110: Properties

Accepted, implemented · 2026-11-28 · updated 2026-12-13 (Delete registry from server works, [1055](1055-unregister.md)) · updated 2026-12-16 (Server refused; the Delete registry error is announced) · Part of [1000 App](1000-app.md)

The Properties screen (`/properties`), opened from the taskbar's Properties button. A sheet
of what the phone already knows, plus Delete registry from server (`POST /auth/unregister`,
[1055](1055-unregister.md)). Screenshots, both from a phone (2026-12-13):
`context/prototypes/properties/properties-paired.png` and `properties-unpaired.png` (registered
but not paired: Paired PC N/A, Delete registry on). The Delete registry popups are in 1055.

## Layout

A `Window` "Properties" in a `ScrollView` on the desktop teal, with `GroupBox`es of
`PropertyRow`s (2010):

| Group | Rows | Source |
|---|---|---|
| You | Name | session `userName` |
| This phone | Name, Device ID (`mono`) | session `deviceName`, `deviceId` masked |
| Paired PC | Name, Unpair button (disabled) | session `pairedWith.pcName` |
| Server | Address (`mono`), Status (with the green dot) | `apiBaseUrl()`, `useConnection` |
| Storage (Soon to come) | blank ProgressBar, "– of 30 GB used" | `STORAGE_LIMIT_GB` |
| About | App, Version (`mono`) | `expo-constants` `expoConfig.name` / `.version` (app.json) |

Then a large **Delete registry from server** button, enabled when the phone has a `device_id`
(off when not registered, and in the testing menu's not-paired look); it asks first, then
unregisters ([1055](1055-unregister.md)). Then **Back**. Back and the title bar's ✕ go back
(`router.back()`), or to Home when nothing is behind (`router.replace('/home')`, e.g. a deep
link). _ and ▫ are off.

## Values

- **Device ID** shows the first 5 and last 3 characters with `***` between
  (`3f9a7***c5a`); an ID of 8 characters or fewer shows only `***`. Never the whole ID.
- **Missing values** (2010 PropertySheet rule): **Unknown** when it exists but isn't known
  (names, server address, app name / version); **N/A** when it doesn't exist (no device ID
  because the phone isn't registered, no paired PC). Blank strings count as missing.
- **Server** is the file server, not the PC. **Address** is `EXPO_PUBLIC_API_BASE_URL` from
  `.env` as set (through `apiBaseUrl()`, trailing slash dropped); Unknown when unset.
  **Status** reuses Server status's `useConnection` hook (`GET /auth/me`, then
  `GET /devices/paired`), not `GET /health`, and its `connectionSegment` (2026-12-16), with
  two differences: not registered is Not connected, and not paired is Connected:

  | Phone | Status |
  |---|---|
  | Not registered (no `deviceId`) | Not connected; the check doesn't run |
  | Check running | Checking… |
  | Logged in, paired or not | Connected + green dot |
  | Cloudflare refused (1100) | Server refused |
  | Check failed | Can't reach server |

  `/health` only says the server is up; this check also proves the session works, which is
  what "Connected" means on every screen.
- **Storage** shows no number until storage is counted (Future Features: storage size limit).

## Testing menu

- **Properties**: the real screen, from the session.
- **Properties - not paired** (`?state=notPaired`): the HTML prototype's not-paired look, not
  `properties-unpaired.png`: every session value left out (Unknown / N/A), Status N/A, no
  connection check, and Delete registry off. Release builds ignore the state.

## Not built yet

Unpair (not planned yet), real storage numbers, font licence credits under About (2020).
