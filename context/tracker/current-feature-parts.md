# Feature Parts

The parts of the feature named in [current-feature.md](current-feature.md) `## Scope`.
Managed by `/current-feature`; cleared by `complete` once the whole feature is in `main`.

## Next

<!-- Parts planned but not started, in order. Each is a "### Part N: <title>" block with
the notes worked out so far (source, goal, requirements, open questions). `load` moves
the first one into ## Details of current-feature.md. -->

### Part 2: Rename a file on the server

- **Source**: user description (2026-12-14), server `API.md` `POST /files/rename-file`.
- **Goal**: Ok in the rename popup sends `POST /files/rename-file` and waits for the answer
  before closing.
- **Requirements so far**:
  - `renameFile(fileId, fileName)` in `api/files.ts`, body `{ file_id, file_name }` (stem only,
    trimmed), `auth: true`, returns `{ file_id, file_name }`; types `RenameFileRequest` /
    `RenameFileData` in `api/types.ts`; path in `API_PATHS`.
  - Ok → the popup's busy look until the server answers; ✕ / Cancel / Back do nothing meanwhile.
  - 200: the popup closes and the row shows the returned `file_name` (the server's, with its
    lower-cased extension), keeping its place in the list and the search filter.
  - 400: the popup stays open with the error line (the name the server refused).
  - 409: the file can no longer be renamed (the PC downloaded it): say so, close, reload the list.
  - 404: the file is gone: say so, close, reload the list.
  - 401 / 403 / network / 5xx: an error look (Dialog with code and details, or the popup's
    error line), the field keeps what was typed so Ok can be tried again.
  - Tests: the client call (exact body, auth header, envelope, each error status), and the
    screen's flow for each status with `fetch` mocked.
  - Update record 1070 (the rename flow) and CLAUDE.md's routes table (a rule-file pointer;
    the route itself is in `API.md`).
- **Open questions**: one error look for all failures, or a Dialog for 401/403/network and the
  inline line only for 400? Reload the whole list after a 409/404, or just drop the row?

## Done

- 2026-12-14: Part 1: Rename popup UI
