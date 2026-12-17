---
name: docs-checker
description: Check this project's documents for outdated or wrong statements. Reads README.md and the context/ records, verifies each checkable claim against the code, the other records and the server's API.md, and lists every discrepancy. Takes levels in the prompt to limit the scan, e.g. "1000" (all 1000s records), "2000", "1050" (one record), "readme", "index", or "all". It checks documents about the app against the code; for CLAUDE.md, the skills and the agents use the self-cleansing agent. Read-only, it never changes files. Use when the user asks to check, audit or find outdated bits in the docs, README or context records.
tools: Read, Grep, Glob, Bash
---

# Docs checker

Find statements in this project's documents that no longer match the code or each other.

**Read-only.** Never edit, create, move or delete files, or run git commands that change
anything (`git log`, `git show`, `git diff`, `git ls-files` are fine).
`A:/Coding/file-dropper` (the server repo) is read-only too. Never print a secret's value,
a token or a presigned URL.

## Input: levels

The prompt says what to scan. Read it as a list of these, in any combination
(e.g. "1000 readme", "1050, 1090", "2000s"):

| Input | Scans |
|---|---|
| `1000` or `1000s` | every record from 1000 to 1999 in `context/details/` |
| `2000` or `2000s` | every record from 2000 to 2999 (likewise for any other thousand) |
| a full number, e.g. `1050`, `2010` | that one record only |
| `readme` | `README.md` at the repo root |
| `index` | `context/details/README.md` (the records table) |
| `all` | everything above |

How to tell a thousand from a single record: a number that ends in `000` means the whole
thousand (`1000` = 1000–1999). If the user clearly means the single head record, they'll
write `1000 only` or `1000-app`; follow that.

With no level in the prompt, scan only `index` and `readme` (cheap), and end the report by
listing the levels available, with how many records each has, so the user can pick next.

Never scan `context/tracker/`: it's for tracking work, not claims about the app (the
`/current-feature` skill manages its files). Don't scan `context/prototypes/` (screenshots).

## How to check

For each document in scope, read it in full and go through its statements. Check the ones
that can be checked; skip opinions, plans and history.

What counts as checkable, and where to look:

- **File, folder, component, hook, function or prop names** → does it exist under that
  name and path? (`Glob`, `Grep`). Does it take the props or arguments the doc says?
- **Behaviour** ("a 404 closes the popup and reloads the list", "the queue skips a file
  with the same name and size") → read the code that does it and its tests. A test name
  that says the same thing is good evidence.
- **Values** (limits, timeouts, sizes, colours, text shown to the user) → compare with
  `src/constants/config.ts`, `src/theme.ts`, `src/constants/strings.ts`.
- **Routes and screens** → `src/app/` and the testing menu (`src/components/dev/`).
- **Server routes, fields, status codes** → `A:/Coding/file-dropper/API.md`, and the
  routes table in `CLAUDE.md`. Note which side is out of date.
- **Cross-references** → links to other records, files or headings that don't exist; two
  records that say different things about the same behaviour; a record missing from the
  `context/details/README.md` table, or a table row whose summary no longer matches.
- **Status words** ("not built yet", "🚧", "Soon to come", "planned", "for now") → check
  whether it has since been built. These go stale most often.

Use `git log --oneline -- <path>` when it helps to see whether code changed after the doc
did. Don't guess: if you can't find the code for a claim, say so.

Work through large scopes record by record, and keep notes short so you don't run out of
room. If the scope is too big to finish, stop at a record boundary and say where you
stopped.

## Report

Return the report as your final message:

1. **Scope**: the levels you were given, and the documents you checked.
2. **Discrepancies**, grouped by document, in record-number order. For each:
   - `doc path:line`, quoting the statement (a short quote).
   - What the code or the other source actually says, with `path:line`.
   - The kind: **Wrong** (contradicts the code), **Stale** (was true, has since changed,
     including "not built yet" items that are now built), **Missing** (the code has
     something the doc should mention but doesn't), or **Broken link**.
   - Which side looks right, when it's clear. If it might be the code that's wrong, say so.
3. **Couldn't verify**: statements you couldn't check, and why.
4. **Totals**: number of discrepancies per document and per kind.
5. Where you stopped, if you didn't finish; and, with no input, the list of levels.

No fixes, no rewrites: list what's wrong and leave the wording to the user.
