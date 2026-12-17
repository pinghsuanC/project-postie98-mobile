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
| 1030 | [Session store (Zustand) and routes](1030-session-store.md) | Zustand session store, route layout, router testing notes |
| 1040 | [Server enums](1040-enums.md) | `enums.ts`: server `StrEnum`s as `as const` objects + union types |
| 1050 | [Register](1050-register.md) | Register form, name rule, register → save → log-in flow, error dialogs |
| 1055 | [Unregister](1055-unregister.md) | Delete registry from server on Properties: confirm Dialog, `POST /auth/unregister`, 409 while files wait, then forget the device, the Cloudflare values and the session, and go to Server config |
| 1060 | [Home](1060-home.md) | Home's five looks, the connection check (`/auth/me`, `/devices/paired`), live greeting and quote of the day, buttons, taskbar |
| 1070 | [Server files](1070-server-files.md) | "Server status": files sent and not downloaded yet (`/files/sent`), search, loading / failure / empty, a status bar with the connection, rows with size, type, "Uploaded" date and status; a tap renames the file on the server (`/files/rename-file`) |
| 1080 | [Pairing](1080-pairing.md) | Step 1: scan the PC's QR code, camera permission order (note → Android → error), the scan-once hook, the QR format; step 2: claim the code, then Home (Connected) or the error with Back |
| 1090 | [Upload](1090-upload.md) | "Pending upload": the queue, picking files, the 500 MB limit, status bar, Back window, popups; sending through the session store, Failed files and Retry failed; a tap renames a queued file |
| 1100 | [Server config](1100-server-config.md) | Before Landing: scan the PC's server-config QR code (the Cloudflare Access service token), check it with `/health`, keep it in secure storage; the `CF-Access-*` headers on every request; when the screen shows |
| 1110 | [Properties](1110-properties.md) | Sheet: you, this phone (masked device ID), paired PC, server (`.env` address, status from the shared connection check), storage "Soon to come", Delete registry from server (1055), about; Unknown vs N/A |
| **2000** | [UI](2000-ui.md) | Area head: the look, list of UI files |
| 2010 | [UI components](2010-components.md) | Layers, folders, every component |
| 2020 | [Typography](2020-typography.md) | Text roles, tones, fonts |
| 2030 | [Colour palette](2030-colors.md) | Every colour by name, contrast, icons |
| 2040 | [GIFs](2040-gifs.md) | Slots, session picks, fallback, placeholders |
| 3000s | *(free: e.g. the API contract)* | |
