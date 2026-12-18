# 1090: Upload

Part of [1000 App](1000-app.md)

The "Pending upload" screen (`/upload`, in the `(taskbar)` group), opened from Home's
Upload window. The user picks files into a queue and sends them to the paired PC.
Prototypes: `context/prototypes/upload/`. Components are in [2010](2010-components.md); GIF
slots in [2040](2040-gifs.md).

## Layout

Laid out like Server status ([1070](1070-server-files.md)), with the same search: a
`banner` GIF, then the "Pending upload" window (✕ goes Home) with the search field (the
`sending` GIF takes its place while sending), the file list, a rolling progress bar while
sending, the buttons and the status bar; then the Back window and the taskbar.

- Rows read "name · size", then ✕ (queued), a percent in a fixed-width box (sending),
  "Waiting", or "Failed" (error tone, no ✕).
- The status bar shows the connection ([1060](1060-home.md), the shared check), then the
  file count or the send's step, and the time.
- **The Back window reads Yes / No**, to match Home's Upload window (the prototype's
  Confirm / Cancel, changed 2026-11-18). Yes goes Home; No is disabled, so the window can't
  be dismissed.

| Control | Enabled when |
|---|---|
| Clear all | the queue isn't empty and nothing is sending |
| Add… | nothing is sending |
| Upload | connected (`paired`), a `queued` file, nothing sending, not a testing-menu look |
| Retry failed | shown in Upload's place while a file is Failed (Clear all and Add… hidden); enabled when connected, not a look |

Upload stays off while the connection shows "Checking…".

## The queue

The queue lives in the session store ([1010](1010-app-state.md)), so it outlives the screen.
It isn't kept across app restarts.

- **Add…** opens the document picker, several files at once, with **no cache copy**
  (`copyToCacheDirectory: false`, found on the phone 2026-11-17): in Expo Go,
  expo-file-system only reads inside the running project's own folders, and the picker's
  cache copy lands outside them. `File.digest` failed with "Missing 'READ' permission for
  accessing the file", so every send ended "0 of N sent". The picker's own `content://` link
  isn't checked that way (another app's provider) and `File` reads it through the content
  resolver: `digest` streams it and `upload` sends it with its real size. Nothing is copied,
  so there's nothing to clean up, and the link stays readable while the app runs.
- Picked files join the **end** of the queue in pick order; the picker's link is the id.
- **Size limit:** `MAX_UPLOAD_BYTES`, 500 MB counted in 1024s (as sizes are shown; raised
  from 100 MB on 2026-11-18). The server has no limit. A file **over** it is never added;
  exactly 500 MB is. The rest of the same pick is added.
- A file the picker gives **no size** for is never added (it can't be checked).
- **Duplicates are skipped silently:** the same picker link (still true after a rename), or
  the same name and size (the same document reached another way). Name and size came first,
  when the queue used the picker's cache copies, a new path on every pick; both checks now
  apply. Showing the skipped files is an open question (`open-decisions.md`, UI).
- **One error popup per pick** for files left out: too large wins when files are both too
  large and without a size.
- Search filters what's shown, not the queue.

## Rename

A tap on a **queued** file's name and size (not its ✕) opens the same rename popup as
Server status, with its rules and text ([1070](1070-server-files.md#rename)). Decided
2026-12-15:

- Only `queued` files: waiting, sending and failed rows aren't buttons, and none are while a
  send runs.
- OK sets the file's name to the stem plus the extension as the popup shows it, lower-cased
  (`Dog.PNG` becomes `summer.png`); the id and the link stay, the row keeps its place, and
  Upload sends it as `file_name`. **Nothing is sent to the server on OK.**
- Leaving Upload closes it, also when the taskbar opens Properties over it (Upload stays
  mounted underneath, so the popup closes on blur, not on unmount).

## Popups

Dialogs over the screen; the screen is hidden from TalkBack while one is open, and Android
Back closes it: a pick's left-out files, a send with failures (how many of the files got
through), and all sent.

## Sending

The send runs outside React (`lib/sendQueue.ts`) and reports into the session store, so it
carries on when the user leaves `/upload` and the screen shows the same state on return. It
never throws.

1. The files to send (`queued` for Upload, `failed` for Retry failed) turn `waiting`.
2. **Checksum** per file: `File.digest('SHA-256')`, hashed natively in 64 KB reads, so a
   500 MB file never sits in JS memory.
   **"Preparing…" stays on screen** at least `MIN_PREPARING_MS` (600 ms, decided 2026-11-18),
   over the checksums and the prepare, so the sending GIF and rolling bar are seen.
3. One **`POST /files/prepare-batch-upload`** to the paired PC, `client_ref` `q0`, `q1`, …
   in queue order; `content_type` is the picker's type, else `DEFAULT_CONTENT_TYPE`.
   Results are matched by `client_ref`, not position.
4. Each file is **PUT** to its `upload_url` one at a time, in order (raw bytes, no auth or
   Cloudflare header). A non-2xx answer from R2 is a failure (the upload resolves on any
   status). The url never reaches a log or an error.
   - **Progress never goes back** (seen on the phone 2026-11-18: 0% → 12% → 1% → up): the
     native upload counts the bytes of each attempt at the request body from 0, so a retried
     connection starts over. A report lower than the highest so far is skipped (it still
     restarts the stall wait, since bytes are moving), and the row rounds down, so 100%
     shows only once every byte is written.
   - **Stall timeout:** no progress for `UPLOAD_STALL_TIMEOUT_MS` (30 s) cancels the upload,
     and it fails like any other; each progress report restarts the wait, so a slow but
     moving 500 MB upload is never cut. Server calls keep the client's 10 s timeout.
5. A file whose PUT worked **leaves the list**; one that failed reads "Waiting" until the
   send ends.
6. One **`POST /files/finish-batch-upload`** with the ids whose PUT worked. It is strict on
   the server: a 404 / 409 marks none, so every file of that send fails.
7. All confirmed: the "all sent" popup. Otherwise see Failures.

## Failures and Retry

- **Failed:** every file of a send that finish didn't confirm ends `failed`, whatever went
  wrong, in its first order at the front of the queue.
- **No message per status:** a 403 (revoked) or 404 (PC gone) is a failure like any other,
  as on Home (1060) and Server status (1070). A 401 logs in again first (1010 "Uploads").
- **Retry failed** (the HTML prototype's partial mode) sends only the failed files, as a new
  send (fresh checksum and prepare); its look and outcomes are Upload's.
- **Leaving** `/upload` (Yes, ✕, the taskbar, Android Back) drops the failed files and their
  retry popup, so it can't come back over an empty queue (the taskbar sits outside
  the popup); an "all sent" popup stays. A running send's waiting and sending files stay. A
  file that fails after you've left stays Failed, with its popup, until you next leave.
- **Server rows:** each failed send leaves `pending` rows, which Server status lists like
  any other (1070).

## A send that is replaced

Each send has a run id. After every wait (checksum, prepare, a PUT, its progress, finish)
the send checks it's still the running one; if a reset replaced it (the phone sent back to
Register, 1010, or Delete registry, 1055) it stops and writes nothing more, so a stale send
never refills a reset queue or touches a newer send's files. The check runs after the
"Preparing…" wait too, so a reset during it writes nothing.

A testing-menu look keeps its own mock queue: it never reads or changes the store, and its
Upload stays disabled.
