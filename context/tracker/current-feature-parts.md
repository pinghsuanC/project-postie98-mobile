# Feature Parts

The parts of the feature named in [current-feature.md](current-feature.md) `## Scope`.
Managed by `/current-feature`; cleared by `complete` once the whole feature is in `main`.

## Next

<!-- Parts planned but not started, in order. Each is a "### Part N: <title>" block with
the notes worked out so far (source, goal, requirements, open questions). `load` moves
the first one into ## Details of current-feature.md. -->

### Part 8: Sign-in and pairing fixes from the review

- **Source**: `context/reports/2026-12-15-code-review.md`, Unverified findings, moved out of
  Part 7 on 2026-12-16 (functionality, not accessibility).
- **First, before any decision**: draw flow diagrams of today's behaviour (start-up log-in →
  Register, and Pairing step 2's claim) so the user can confirm what happens, then pick the
  fixes.
- **Register dead end after a sign-in 401** (confirmed by reading): `POST
  /auth/verify-challenge` answers 401 for every failure (fingerprint mismatch, expired or
  reused challenge, bad signature) while the server still knows the device. Start-up sends any
  4xx to Register (`startup.ts` `outcomeOf`; `startup.test.ts` has `it.each([401, 403, 422])`
  for verify). Register reuses the stored key (`register.ts` `storedOrNewKey`), which the server
  still has, so `POST /auth/register` answers 409 on every try. Options: (a) a 401 at log-in
  shows "can't sign in, Retry" instead of Register; (b) Register makes a new key after a 409
  (a second device row; the old one stays active and paired); (c) both. Records 1010, 1050.
- **Pairing claim after leaving step 2** (`pairing/wait.tsx`): no mounted or focus check, so a
  claim that answers after you left still navigates to Home, or sets the error. Question: keep
  the PC in the session (the server did pair) but don't navigate, or drop the result too?
  Record 1080.

## Done

- 2026-12-16: Part 7: Review accessibility fixes and checks
- 2026-12-16: Part 6: Review reuse and structure fixes
- 2026-12-16: Part 5: Review tidy-ups
- 2026-12-16: Part 4: Medium review fixes
- 2026-12-15: Part 3: Log in again after a 401
- 2026-12-15: Part 2: Popups own Back only while their screen is in focus
- 2026-12-15: Part 1: Document consistency
