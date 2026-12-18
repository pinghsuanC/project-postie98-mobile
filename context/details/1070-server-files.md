# 1070: Server files

Part of [1000 App](1000-app.md)

The "Server status" screen (`/server-files`, in the `(taskbar)` group), opened from Home's
"View server files". It lists the files **this phone sent that the PC hasn't downloaded
yet**. Prototypes: `context/prototypes/server/`. Components are in
[2010](2010-components.md); the GIF slot in [2040](2040-gifs.md).

## Layout

A `banner` GIF, then the "Server status" window: a search field, the file list (fixed
height, scrolls inside), Back (and Retry after a failed load), and a status bar with the
connection ([1060](1060-home.md), the shared check), the file count once loaded, and the
time. Retry checks the connection again along with the list. Then the taskbar.

Back and the window's ✕ go back to the Home already in the stack (`goHome()`), or replace
the screen with Home when there's none (opened from the testing menu), so Back never stacks
a second Home.

## Where the list comes from

`GET /files/sent`, once when the screen opens. The server takes the sender from the
session: the request names no device. It returns only `pending` and `uploaded` files, newest
first; the screen keeps that order. The list loads once, so a status that changes while the
screen is open shows on the next visit.

| Load | List shows | Retry |
|---|---|---|
| Loading | a loading line | no |
| Failed (any error) | can't reach the server | yes: loads again |
| Loaded, no files | the empty line | no |
| Loaded, search matches nothing | no match, with the trimmed query | no |

## Rows

Each row is the name over "size · type · Uploaded when · status"; a tap opens the rename
popup.

- **Name** cut to `FILE_NAME_MAX` (20) characters + "…", counting characters, not UTF-16
  units. The row's accessibility label has the full name and the detail line.
- **Type** is the name's extension in capitals, as rename keeps it ("TAR.GZ" for
  `.tar.gz`), left out when the name has none (`Makefile`, `.gitignore`). `/files/sent` has
  no content type, so the name is the only source.
- **Uploaded when** is `created_at` (when the upload was prepared), in local calendar days:
  today with the time, "Yesterday", the date, with the year only in an earlier year. It
  re-reads the clock, so "Today" turns into "Yesterday" at midnight while the screen is open.
- **Status** ends every row, first letter capitalized, in the same muted tone: nothing is
  shown as an error (decided 2026-11-17, replacing an earlier red "Incomplete" in place of
  the date).

## Search

Filters as you type, by name, ignoring case on both sides and spaces around the query.
Upload shares the same match ([1090](1090-upload.md)).

## Rename

This record owns the rename popup's rules (`RenameDialog`, 2010); Upload reuses it for
queued files (1090).

A tap on a row (any status, `pending` too: the server allows both) opens it for that file:

- The field holds the name **without its extension**; the extension shows after it, muted,
  as the server will keep it (`splitFileName`, mirroring the server's
  `file_helper.extension_of`): lower-cased, the last suffix, `.tar.gz` whole; none for
  `README`, `.gitignore` or `notes.`. The extension can't be changed from the phone.
- The field keeps only what the server accepts: letters and digits of any script, spaces,
  `-` and `_` (Python's `\w` has no combining marks, so neither does the filter), as typed
  or pasted, at most `RENAME_MAX_LENGTH` (255) characters.
- OK is off while the trimmed name is blank or the same as before. OK sends the trimmed name.
- Cancel, ✕ and Android's Back close it, except while busy. While it's open the screen
  behind is hidden from screen readers, as with Dialog.

### Sending the new name

OK sends `POST /files/rename-file` with `{ file_id, file_name }`. Until the answer the popup
is busy: the field and buttons are off, it can't be closed, and a second OK sends nothing.

| Answer | Popup | List |
|---|---|---|
| 200 | closes | that row shows the returned `file_name` (the server's, with the old extension lower-cased), same place; no reload |
| 400 | stays, its error line, the typed name kept | unchanged |
| 404 | closes; error Dialog: the file is gone | reloads |
| 409 | closes; error Dialog: the PC already downloaded it | reloads |
| Cloudflare refusal ([1100](1100-server-config.md)) | stays, its error line | unchanged |
| 401 (after logging in again failed, [1010](1010-app-state.md)) / 403 / 422 / no envelope | stays, its error line with the status | unchanged |
| no answer / timeout / 5xx | stays, its error line | unchanged |

Decided 2026-12-15: failures that leave the popup open use its one error line (OK tries
again), not an error Dialog with code and details; after a 404 / 409 the whole list reloads
(it also picks up anything else that changed), not just that row. The reload runs behind the
Dialog. An answer that arrives after the screen has closed changes nothing.

**Another screen on top** (2026-12-15): Server status stays mounted under it, so it closes
the rename popup and its error Dialog when it loses focus, as Upload does. A rename already
sent keeps going: its answer still updates the list (200) or reloads it (404 / 409), but
opens nothing and leaves alone any popup opened since (a count that goes up on each blur
tells the two apart).
