# Feature Parts

The parts of the feature named in [current-feature.md](current-feature.md) `## Scope`.
Managed by `/current-feature`; cleared by `complete` once the whole feature is in `main`.

## Next

<!-- Parts planned but not started, in order. Each is a "### Part N: <title>" block with
the notes worked out so far (source, goal, requirements, open questions). `load` moves
the first one into ## Details of current-feature.md. -->

### Part 2: Popups own Back only while their screen is in focus

- **Source**: `context/reports/2026-12-15-code-review.md`: High "Back on Properties is swallowed",
  Medium "popup Back logic written five times", Medium "Taskbar reachable while a popup is open".
- **Goal**: Android Back on Properties always leaves Properties, and a popup on Upload or
  Server status never acts while another screen is on top.
- **Requirements (draft)**
  - One focus-aware hook in `lib/` registers a popup's Back handler only while its screen is
    focused; Register, Properties, Upload, `useRenameFile` and `QrScanStep` use it.
  - Server status closes its rename popup and error Dialog when it loses focus, as Upload does.
  - While a popup is open, the Taskbar can't be tapped or reached by TalkBack.
- **Open questions**: how the layout learns a popup is open (a session flag, or drawing popups
  at layout level).

### Part 3: Log in again after a 401

- **Source**: `context/reports/2026-12-15-code-review.md`: High "no log-in again after a 401". The server enforces
  the 24 h session since 2026-12-13 (`server/repositories/session.py:28`).
- **Goal**: an expired session doesn't strand the app on "Can't reach your server".
- **Requirements (draft)**
  - A server 401 on a protected request logs in again once with the stored key and retries.
  - If logging in again fails, the app goes back to Landing.
  - CLAUDE.md's "the server doesn't enforce it yet" line and record 1060's "left for later"
    are updated. (CLAUDE.md's line is fixed in Part 1; 1060 here, with the fix.)
- **Open questions**: retry inside `api/client.ts`, or a wrapper in `lib/`; what an upload in
  progress does when its session expires mid-send.

### Part 4: Medium review fixes

- **Source**: `context/reports/2026-12-15-code-review.md`, the four Medium findings not in Part 2.
- **Requirements (draft)**
  - One shared error classifier in `lib/` (unreachable / Cloudflare refused / status); Register,
    Unregister, Rename and Home treat a Cloudflare refusal the same way as start-up does.
  - `RenameDialog` and `FileList` text moves into `strings.ui`; the shared search, count and
    no-match strings are defined once.
  - The Properties Dialog announces the error after a failed Delete registry (a `key` per
    outcome, or re-focus when the message changes).
  - Live changes are announced: the rename error and busy line, ListBox empty text, StatusBar,
    ResultPopup, and the server-config and pairing waits.

### Part 5: Low review fixes

- **Source**: `context/reports/2026-12-15-code-review.md`, Low findings and Unverified. Pick which to keep when loaded.
- **Candidates**
  - Shared `SearchField` and status-bar segment helper; one `lib/navigation.ts`.
  - `fileType` built on `splitFileName` (`backup.tar.gz` shows "GZ" today).
  - `connectionSegment` reused by Properties' server status.
  - Layering: `StatusSegment` type lower, mocks out of `components/dev`, one home for the queue types.
  - A `useUploadPopups` hook to shrink `upload.tsx`.
  - Dead code: `...qrScan` spread, `answerChallenge` export, `Spacing` type, unused props;
    `Platform.ANDROID` instead of repeated `'android'`.
  - `localDayNumber` moves to a date helper.
  - Text joined from pieces in `GroupBox` and `StatusBar`; `ID_MASK` into `strings.ts`.
  - `PRESS_SHIFT` and `ON_TOP` into `theme.ts`.
  - Accessibility: a reason for the disabled Unpair; TitleBar wraps, is a header, and hides
    disabled buttons from TalkBack; Back held while server config is checking.
  - To confirm first (unverified): Register dead end after a fingerprint 401; pairing claim
    navigating after you left; title-bar hit slops overlapping; the 150% font cap.

## Done

- 2026-12-15: Part 1: Document consistency
