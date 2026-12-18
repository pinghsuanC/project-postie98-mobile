# 1110: Properties

Part of [1000 App](1000-app.md)

The Properties screen (`/properties`), opened from the taskbar's Properties button. A sheet
of what the phone already knows, plus Delete registry from server
([1055](1055-unregister.md)). Screenshots, both from a phone:
`context/prototypes/properties/properties-paired.png` and `properties-unpaired.png`
(registered but not paired: Paired PC N/A, Delete registry on).

## Layout

A `Window` "Properties" on the desktop teal, with group boxes of property rows (2010):

| Group | Rows from |
|---|---|
| You | the session's user name |
| This phone | the session's device name and masked device ID |
| Paired PC | the session's `pairedWith` |
| Server | the `.env` address and the connection check |
| About | the app's name and version from `app.json` |

Then **Delete registry from server**, enabled only when the phone has a `device_id`, and
**Back**. Back and the ✕ go back, or to Home when nothing is behind (e.g. a deep link).

## Values

- **Device ID** shows the first 5 and last 3 characters with `***` between
  (`3f9a7***c5a`); an ID of 8 characters or fewer shows only `***`. Never the whole ID.
- **Missing values:** **Unknown** when it exists but isn't known
  (names, server address, app name / version); **N/A** when it doesn't exist (no device ID
  because the phone isn't registered, no paired PC). Blank strings count as missing.
- **Server** is the file server, not the PC. **Address** is `EXPO_PUBLIC_API_BASE_URL` as
  set (trailing slash dropped).
- **Status** is the shared connection check ([1060](1060-home.md)), not `GET /health`:
  `/health` only says the server is up, while the check also proves the session works,
  which is what "Connected" means on every screen. Two differences from the other screens:
  not registered is Not connected (the check doesn't run), and logged in but not paired is
  Connected.

## Testing menu

**Properties - not paired** is the HTML prototype's not-paired look, not
`properties-unpaired.png`: every session value left out (Unknown / N/A), Status N/A, no
connection check, and Delete registry off.
