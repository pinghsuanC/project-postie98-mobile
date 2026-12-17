# Feature Parts

The parts of the feature named in [current-feature.md](current-feature.md) `## Scope`.
Managed by `/current-feature`; cleared by `complete` once the whole feature is in `main`.

## Next

<!-- Parts planned but not started, in order. Each is a "### Part N: <title>" block with
the notes worked out so far (source, goal, requirements, open questions). `load` moves
the first one into ## Details of current-feature.md. -->

### Part 3: Trim the screen records in the 1000s

Records 1050, 1055, 1060, 1070, 1080, 1090, 1100, 1110.
- One owner per shared rule, others link: the Cloudflare refusal and its message → 1100;
  logging in again after a 401 → 1010; `useConnection` and "Checking…" held for
  `MIN_CHECKING_MS` → 1060.
- Exact UI strings go unless the wording was a decision (e.g. Yes / No to match Home).
- Drop "Not built yet" / "Not done" / "Still open" after the user has moved what they want
  to `## Future features` (open question in Part 1).
- 1090's "Uploads" note on a 401 mid-send repeats 1010's "Uploads" bullet (1010 owns it).
- Drop code maps (test IDs, hook names, "the popups' testID is…"), stale lines (1090's
  "Built in three parts on `feature-branch-upload`", the "re-login was built" parentheticals).
- Keep the phone-found gotchas: Home's 2,400 px button, the `(taskbar)` Stack colour, Open
  camera's width, the blocked-permission request, the picker's cache copy, progress never
  going back, the stall timeout, the `useResetHistory` vs `replace` reason.

### Part 4: Trim the 2000s records

Records 2000, 2010, 2020, 2030, 2040.
- 2010: sort its 15 "As built" sections into decisions and gotchas (keep, under the
  component they belong to) and code map (drop); the component tables become name and
  purpose (open question in Part 1); drop "Plan (one feature per layer…)".
- 2020, 2030, 2040: drop status lines and "Plan (tests first)"; fold their "As built" the
  same way.
- 2010's "Planned, not built" notes (ListBox selection, Dialog `loading`) are to-dos.

### Part 5: Light pass on the project README

`README.md` is a front page for people, not a decision log: drop only code maps and
anything that repeats the records; keep the flow, flowchart and overview.

## Done

- 2026-12-16: Part 2: Trim the app-wide 1000s records
- 2026-12-16: Part 1: Say what a design record keeps
