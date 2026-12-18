# Details

The decisions behind the app, and the reasons for them, one topic per file.

Thousands are areas, each with a short head file that lists its files. Files go in steps of 10
(`2010`, `2020`, …) so new ones can be inserted between without renaming.

## What a record keeps

A record says what was decided and why: what someone reading the code couldn't work out
from it, or would undo by mistake. The code, the tests, `strings.ts` and git say the rest.

**Keep:**
- Decisions and their reasons ("decided 2026-11-19: …", why Zustand over React Context).
- Rules the code must follow (the QR code is never a route param; states never reach `prod`).
- Gotchas found while building, which the code can't explain (the emulator's `10.0.2.2`, the
  picker's cache copy, a `RESET` needing the Stack's whole state).
- A one-line pointer to the code that carries a decision out, when it helps to find it.

**Leave out:**
- Status and update lists ("Accepted, implemented", "updated 2026-12-15 (…)"): git keeps them.
  Under the title, only `Part of [<area head>](…)`.
- Plans for work that's built ("Plan (tests first)"): the tests and git show it. Plans for
  the next part live in `context/tracker/`.
- To-dos ("Not built yet", "Not done", "Still open"): they go to
  `context/tracker/open-decisions.md`.
- Code maps: which function lives in which file, test IDs, every prop, route trees.
- User-facing text word for word: `strings.ts` owns it. Quote it only when the wording itself
  was the decision.
- What another record or `CLAUDE.md` already says: one record owns a rule, the others link to
  it.

**Edit in place.** When a decision changes, rewrite the record to say what holds now. Keep
the old choice only as one line, "replaces X, because Y", when the reason still matters.

| # | File | About |
|---|---|---|
| **1000** | [App](1000-app.md) | Area head: what the app is, screen map |
| 1010 | [App state and session](1010-app-state.md) | Storage vs session, start-up order, logging in again after a 401 |
| 1020 | [Environments and the testing menu](1020-environments.md) | `APP_ENV`, `API_BASE_URL`, who sees the dev menu |
| 1030 | [Session store (Zustand) and routes](1030-session-store.md) | Why one Zustand store, route rules, router testing notes |
| 1040 | [Server enums](1040-enums.md) | `enums.ts`: server `StrEnum`s as `as const` objects + union types |
| 1050 | [Register](1050-register.md) | Name rule, one registration at a time, register → save → log in, why a failed log-in goes to Landing and a 409 isn't retried |
| 1055 | [Unregister](1055-unregister.md) | Delete registry from server: what 200 / 403 / 409 mean, when the phone forgets everything (Cloudflare values too), why the history is reset |
| 1060 | [Home](1060-home.md) | The five looks, the shared connection check (`useConnection`, "Checking…" held), greeting and quote, taskbar; layout gotchas |
| 1070 | [Server files](1070-server-files.md) | "Server status": the files sent and not downloaded, load states, row rules, search; the rename popup's rules and outcomes |
| 1080 | [Pairing](1080-pairing.md) | The shared QR scan (camera permission order, scan once, the code never a route param), the QR format; claiming the code and its 2 s hold |
| 1090 | [Upload](1090-upload.md) | "Pending upload": the queue (no cache copy, 500 MB, duplicates), renaming queued files, sending (progress, stall timeout, strict finish), Failed and Retry failed |
| 1100 | [Server config](1100-server-config.md) | The Cloudflare Access token from the PC's QR code, when the screen shows, a refusal after start-up (one owner), the `CF-Access-*` headers only to the API's origin |
| 1110 | [Properties](1110-properties.md) | Sheet of what the phone knows: masked device ID, Unknown vs N/A, Status from the shared check not `/health` |
| **2000** | [UI](2000-ui.md) | Area head: the look, list of UI files |
| 2010 | [UI components](2010-components.md) | Layers, what each component is for, their decisions and gotchas (popups and screen readers, Android's Back, the taskbar) |
| 2020 | [Typography](2020-typography.md) | Text roles, tones, fonts and why, bold / italic and scaling gotchas |
| 2030 | [Colour palette](2030-colors.md) | Every colour by name, contrast, icon colours |
| 2040 | [GIFs](2040-gifs.md) | Slots, no frame, empty slots keep their size, session picks, fallback |
| 3000s | *(free: e.g. the API contract)* | |
