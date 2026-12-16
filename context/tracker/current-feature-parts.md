# Feature Parts

The parts of the feature named in [current-feature.md](current-feature.md) `## Scope`.
Managed by `/current-feature`; cleared by `complete` once the whole feature is in `main`.

## Next

<!-- Parts planned but not started, in order. Each is a "### Part N: <title>" block with
the notes worked out so far (source, goal, requirements, open questions). `load` moves
the first one into ## Details of current-feature.md. -->

### Part 6: Review reuse and structure fixes

- **Source**: `context/reports/2026-12-15-code-review.md`, Low findings (Reusability and
  Structure), checked against the code on 2026-12-16 (the report's line numbers are older).
  Split from Part 5. Pick which to keep when loaded.
- **Candidates**
  - Shared `SearchField` (the search `TextField` is built on Server status and Upload) and a
    status-bar segment helper (both build connection · count or "Sending…" · clock); one
    `lib/navigation.ts` (`goHome` in `server-files.tsx` and `upload.tsx`; "canGoBack ? back :
    …" in `properties.tsx`, `pairing/scan.tsx`, `pairing/wait.tsx`).
  - `fileType` (`lib/format.ts`) built on `splitFileName` (`lib/fileName.ts`):
    `backup.tar.gz` shows "GZ" today, while rename keeps ".tar.gz".
  - `connectionSegment` reused by Properties' server status (`lib/properties.ts`); the two
    differ only for `unpaired`, on purpose.
  - Layering: `StatusSegment` type lower (`lib/properties.ts` and `lib/useConnection.ts` import
    it from `components/ui`), `mockSentFiles` out of `components/dev` (`lib/useRenameFile.ts`
    imports it), one home for the queue types (`state/session.ts` and `lib/uploadQueue.ts`
    import each other's types).
  - A `useUploadPopups` hook to shrink `upload.tsx` (255 lines).

### Part 7: Review accessibility fixes and checks

- **Source**: `context/reports/2026-12-15-code-review.md`, Low findings (Accessibility) and
  Unverified, checked against the code on 2026-12-16. Split from Part 5. Pick which to keep
  when loaded.
- **Candidates**
  - A reason for the disabled Unpair (TalkBack hears only "Unpair, disabled").
  - TitleBar cuts long titles to one line, isn't a header, and its disabled buttons are still
    TalkBack stops.
  - Back isn't held while server config is checking (the scan look holds it; `usePopupBack`
    from Part 2 could).
  - To confirm first (unverified): Register dead end after a fingerprint 401 (start-up sends
    any 4xx to Register, which reuses the stored key, so a still-active key gets 409 each
    time); the pairing claim navigating to Home after you left (no focus or mounted check);
    title-bar hit slops overlapping; the 150% font cap (2020 sets 1.5 on all text, and no
    record names a 200% target).

## Done

- 2026-12-16: Part 5: Review tidy-ups
- 2026-12-16: Part 4: Medium review fixes
- 2026-12-15: Part 3: Log in again after a 401
- 2026-12-15: Part 2: Popups own Back only while their screen is in focus
- 2026-12-15: Part 1: Document consistency
