# 1070: Server files

Accepted, implemented · 2026-11-17 · updated 2026-12-15 (rename on the server) · updated 2026-12-15 (a 401 logs in again first, 1010) · updated 2026-12-16 (a Cloudflare refusal on rename: `refused`) · updated 2026-12-16 (SearchField; `.tar.gz` shows TAR.GZ) · Part of [1000 App](1000-app.md)

The "Server status" screen (`/server-files`, in the `(taskbar)` group), opened from Home's
"View server files". It lists the files **this phone sent that the PC hasn't downloaded
yet**. Prototypes: `context/prototypes/server/server-files.png`, `server-empty.png`.
Components are in [2010](2010-components.md); the GIF slot in [2040](2040-gifs.md).

## Layout (top to bottom, scrolls on short screens)

1. `banner` GIF, large.
2. **Window** "Server status": its ✕ goes to Home.
   - **Search field**: `SearchField` (2010): TextField with the `search` icon, placeholder
     "Search files", no visible label (`labelHidden`; screen readers still hear "Search files").
   - **FileList** (fixed height, scrolls inside): name over "size · type · Uploaded when · status".
     Each row is a button: a tap opens the rename popup (see Rename).
   - **Buttons**: Back (always), Retry (only after a failed load).
   - **StatusBar** (added 2026-11-18, as on Upload, 1090): the connection ("Checking…",
     then "Connected" with the green dot, "Not connected", "Can't reach server" or "Server
     refused" (Cloudflare, 1100)) ·
     "N files" (only once the list has loaded) · the time. The connection is Home's
     `checkConnection()` through `lib/useConnection.ts`, the hook Upload uses too, with
     "Checking…" held for `MIN_CHECKING_MS`. Retry checks the connection again along with
     the list. A testing-menu state shows Connected without checking.
3. **Taskbar** from the `(taskbar)` layout.

Back and ✕ use `goHome()` (`lib/navigation.ts`, `router.dismissTo('/home')`): back to the Home already in the stack, or a
replace when the screen was opened another way (testing menu), so Back never stacks a
second Home.

## Where the list comes from

`GET /files/sent` (`getSentFiles()`, `api/files.ts`), once when the screen opens. The
server takes the sender from the session: the request names no device. It returns only
`pending` and `uploaded` files, newest first; the screen keeps that order.

| Load | List shows | Retry |
|---|---|---|
| Loading | "Loading…" | no |
| Failed (any error: unreachable, 401 that logging in again didn't fix, 403, 5xx) | "Can't reach your server" | yes: loads again |
| Loaded, no files | "No files on server" | no |
| Loaded, search matches nothing | `No files match "x"` (the trimmed query) | no |

## Rows

- **Name** cut to `FILE_NAME_MAX` (20) characters + "…" (`trimName`, counts characters, not
  UTF-16 units). The row's accessibility label has the full name and the detail line.
- **Detail** (`strings.format.fileDetail`): `formatSize` · type · "Uploaded" + `formatWhen`
  of `created_at` (when the upload was prepared) · status. The **type** is the name's
  extension in capitals (`fileType`: "JPG"; "TAR.GZ" for `.tar.gz`, since 2026-12-16 the
  extension rename keeps, from `splitFileName`, where it was "GZ"), left out when the name has
  none (`Makefile`, `.gitignore`); `/files/sent` has no content type, so the name is the
  only source. Sizes: "845 KB", "2.3 MB" (one decimal, no trailing ".0"). Times:
  ("Today 4:12 PM", "Yesterday", "Nov 10", or "Nov 10, 2025" in an earlier year; local
  calendar days, `DATE_LOCALE`). The times re-read the clock (`useNow`), so "Today" turns
  into "Yesterday" at midnight while the screen is open.
- **Status**: every row ends with the file's server status, first letter capitalized
  (`strings.format.fileStatus`): "2.3 MB · JPG · Uploaded Today 4:12 PM · Pending". Every status
  uses the same muted tone, nothing is shown as an error (decided 2026-11-17, replacing an
  earlier red "Incomplete" in place of the date; the prototype has no status). The list
  loads once, so a status that changes while the screen is open shows on the next visit
  (live updates are a future feature).

## Search

Filters as you type, by name, ignoring case on both sides, ignoring spaces around the
query. Clearing it shows every file again.

## Rename (2026-12-14)

A tap on a row (any status, `pending` too: the server allows both) opens **RenameDialog**
([2010](2010-components.md)) over the screen, for that file:

- The field holds the name **without its extension**; the extension shows after it, muted,
  as the server will keep it (`splitFileName`, `lib/fileName.ts`, mirroring the server's
  `file_helper.extension_of`): lower-cased, the last suffix, `.tar.gz` whole; none for
  `README`, `.gitignore` or `notes.`. The extension can't be changed from the phone.
- The field keeps only what the server accepts (`filterFileStem`): letters and digits of any
  script, spaces, `-` and `_` (Python's `\w` has no combining marks, so neither does the
  filter), as typed or pasted, at most `RENAME_MAX_LENGTH` (255) characters, with the counter.
- OK is off while the trimmed name is blank or the same as before. OK sends the trimmed name.
- Cancel, ✕ and Android's Back close it, except while busy. While it's open the screen behind
  is hidden from screen readers (`no-hide-descendants`), as with Dialog.

### Sending the new name (2026-12-15)

OK sends `POST /files/rename-file` (`renameFile`, `api/files.ts`) with `{ file_id, file_name }`,
the trimmed name without extension. `renameServerFile` (`lib/renameFile.ts`) turns the answer
into an outcome and never throws, like `unregisterPhone` (1055). Until the answer the popup is
busy: "Renaming…", field and buttons off, ✕ / Cancel / Back do nothing, and a second OK sends
nothing.

| Answer | Outcome | Popup | List |
|---|---|---|---|
| 200 | `done` | closes | that row shows the returned `file_name` (the server's, with the old extension lower-cased), same place; search uses the new name; no reload |
| 400 | `badName` | stays, error line "Use only letters…", typed name kept | unchanged |
| 404 | `gone` | closes; error Dialog "This file is no longer on the server." | reloads |
| 409 | `locked` | closes; error Dialog "Your PC already downloaded this file…" | reloads |
| Cloudflare Access refusal (1100, 2026-12-16) | `refused` | stays, error line "Your server turned this phone away. Close and reopen the app to scan its code again." | unchanged |
| 401 (after logging in again failed, [1010](1010-app-state.md)) / 403 / 422 / no envelope | `rejected` | stays, error line "The server refused the rename (status)." | unchanged |
| no answer / timeout / 5xx | `unreachable` | stays, error line "Can't reach your server. Try again." | unchanged |

Decided 2026-12-15: failures that leave the popup open use its one error line (OK tries
again), not an error Dialog with code and details; after a 404 / 409 the whole list reloads
(it also picks up anything else that changed), not just that row.

The error Dialog (`kind="error"`, heading "Error", OK) closes on OK or Android's Back; while
it's open the screen behind is hidden from screen readers. The reload runs behind it, with
"Loading…" as on opening. An answer that arrives after the screen has closed changes nothing.
In a testing-menu state OK only closes the popup (the list is a mock).

The popup's and the Dialog's state, the request, Back and the outcomes live in
`useRenameFile` (`lib/useRenameFile.ts`), as Properties keeps Delete registry in
`useUnregisterDialog` ([1055](1055-unregister.md)); the screen passes it the loaded files, `reload` and an
`onRenamed(fileId, fileName)` that swaps the name into its list.

## Testing menu

`?state=files` shows `mockSentFiles(now)` (`lib/dev/`, the prototype's six files,
one `pending`, times counted back from now); `?state=empty` shows "No files on server".
`?state=renameOpen`, `renameBusy` and `renameError` show the mock list with the rename popup
open on its first file: as tapped, "Renaming…" (can't be closed), and the refused-name line;
OK there only closes the popup. None calls the server; prod builds ignore them all.

## Not built yet

Refreshing while the screen stays open, and acting on `pending` files beyond renaming them.
