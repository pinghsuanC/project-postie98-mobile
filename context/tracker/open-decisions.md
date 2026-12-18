# Open Decisions

Questions not decided yet, then the planned features. Once a question is decided, it
becomes a numbered record in `context/details/` (and a row in its `README.md`) and leaves
this list. Questions already written up in a record stay
there, not here: final GIF slots and addresses (2040), the `eas.json` profiles (1020).

## Server routes

- **GIFs:** 2040 wants one pick per slot at start-up (e.g. `GET /gifs`), but the server
  only plans one `welcome_gif` in `/auth/me` (🚧 in its `API.md`). Agree a route with the
  server.
- **Quote of the day:** keep the local list (`assets/quotes.json`) or add a server route.
- **Sharing "loading" timeout:** 10–15 s suggested. Normal requests use 10 s
  (`REQUEST_TIMEOUT_MS`).
- **Sharing "Please wait" popup:** the Shared file screen's loading popup needs a `loading`
  kind of `Dialog` (a GIF in place of the icon, no buttons, ✕ off, closed by the app) and
  the `loading` GIF slot (`assets/gifs/loading.gif` is there). Build both with Sharing.
  The Shared file screen also shows the `banner` GIF at its top, as Register does.

## UI

- **Error popup headings:** Landing's popups have their own titles, and Shared file uses
  "Process Aborted" and Upload success "Upload complete". Register uses "Error" (1050).
  Home, Pairing and Upload errors still need theirs.
- **Narrow screens:** check every screen at ~360 px wide; the Upload button row is the
  tightest.
- **Checks only a phone can do (Register, 1050):** the name filter's `\p{L}` / `\p{M}` /
  `\p{N}` under Hermes, no flash of a rejected character in the filtered fields, and the
  keyboard not covering the button. Jest can't test these.
- **Largest text size:** check every screen on a device with the system font size at its
  largest (text scales up to 200%, 2020).
- **Font credits:** credit the four fonts (all SIL OFL 1.1) under About on Properties (2020,
  1110).
- **Duplicate picks on Upload are skipped silently:** a file already in the queue (same name
  and size; with the rename part, also the same picker link) isn't added again, and nothing
  says so (1090). Show which files were skipped, e.g. a popup listing them, like the "too
  large" one? And should a different file with the same name and size still count as a
  duplicate?
- **App icon:** `app.json` still has Expo's default icon, which Android shows on the home
  screen and in its Share menu (the name is now `Postie98`).

## Setup

- **Expo Go → dev build:** when to switch. Sharing (receiving files from the Share menu)
  needs a dev build.

## Start-up

- **Register dead end after a 403 / 422 (found 2026-12-16):** start-up still sends a phone to
  Register, keeping its device and key, after a 403 (revoked) or 422 from challenge or verify,
  or any 4xx from `/auth/me` (1010). Register reuses the stored key, so a device whose key the
  server still holds gets 409 on every try, the same dead end the 401 had (1050). Should a
  revoked phone get its own Landing popup (like Can't sign in), or clear the device and make a
  new key? Depends on whether the planned PC-side revoke wipes the public key (`API.md`).

## Future features

<!-- Only change this section when the user asks, through /current-feature future. -->

Planned features, not built yet, grouped by the app's sections (the same ones as the
prototype's dev menu). Unlike the questions above, these are already wanted, and an item
stays until the user asks to change or remove it, even once it's built.

### Register
- User register and login

### Pairing
- Cancel button on Pairing step 2 (while waiting for the server)
- Tell claim failures apart in step 2's message (404 invalid / expired / used code vs 409 already paired) instead of the one message

### Server
- Storage size limit (keep the total below 30 GB)
- Storage free tier checking (stop working if the current month's quota has been met)
- Live file statuses on Server status: refresh the list while the screen is open, so a status change (e.g. the PC downloading a file) shows without reopening it
- Check R2 in the server's `/health` (e.g. a `head_bucket` on the configured bucket), so a wrong bucket name or an R2 token without access fails the deploy's health step right away, not at the phone's first upload (a server repo change)
- Act on `pending` files beyond renaming them (cancel or delete), once `POST /files/cancel` (🚧) or the server's cleanup sweep exists; failed sends leave `pending` rows until then

### Upload
- Rename files on the phone
- File previews
- Chunking larger files (allow up to 10 GB)
- Cancel during upload
- Parallel PUTs: send several files at once instead of one at a time

### Device & User (Properties)
- Unpair from the paired PC (the button on Properties is greyed out "Soon to come")

### Whole app
- iOS compatibility (turn it into a web app)
- Multi-language support (all text is already in `strings.ts`; CJK fonts noted in `context/details/2020-typography.md`)
- Custom splash screen: Win98 teal background and a pixel-art icon, matching Landing so the handoff doesn't flash. Android 12+ allows only a colour and one centred image (masked to a circle); no text or GIFs. Check it in a release build, not Expo Go
- Clean up the app's routes, so each screen has one clear route
- Define how the app handles each kind of error (an expired Cloudflare service token, a revoked device, the server unreachable, and so on), so every screen shows a clear message and what to do next
