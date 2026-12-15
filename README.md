# Project Postie98 Mobile

The Android app for Project Postie98.

## How it works

<table>
  <tr>
    <td align="center"><img src="context/prototypes/server-config/server-config-scan.png" width="150" alt="Connect screen with the Open camera button"><br><sub>1. Connect</sub></td>
    <td align="center"><img src="context/prototypes/register/register.png" width="150" alt="Register screen"><br><sub>2. Register</sub></td>
    <td align="center"><img src="context/prototypes/pairing/pairing-1-scan.png" width="150" alt="Pair screen with the Open camera button"><br><sub>3. Pair</sub></td>
    <td align="center"><img src="context/prototypes/home/home-paired-01.png" width="150" alt="Home screen"><br><sub>4. Home</sub></td>
    <td align="center"><img src="context/prototypes/server/server-files.png" width="150" alt="Server files screen"><br><sub>5. Server files</sub></td>
    <td align="center"><img src="context/prototypes/upload/upload-in-progress.png" width="150" alt="Upload screen sending files"><br><sub>6. Upload</sub></td>
  </tr>
</table>

```mermaid
flowchart LR
  Connect["Connect (scan the PC's server code)"] --> Register
  Register --> Pair["Pair (scan the PC's QR code)"] --> Home
  Home <--> Files[Server files]
  Home <--> Upload
```

1. **Connect**: on first launch, scan the server code that the desktop app shows. It holds
   the key that lets the phone through the Cloudflare tunnel in front of your server. The
   phone checks it against the server, then keeps it in the phone's secure storage (never in
   the app's settings, which anyone with the APK could read). It looks like the Pair screen,
   with its own text. The desktop app lives in its own repo,
   [project-postie98](https://github.com/pinghsuanC/project-postie98).
2. **Register**: enter your name and a name for the phone. The phone registers itself with
   your own server; there's no password to remember.
3. **Pair**: open the camera and scan the pairing QR code that the desktop app shows. A
   phone pairs with one PC.
4. **Home**: greets you with a quote of the day, checks the connection to your server, and
   asks whether you want to upload.
5. **Server files**: see and search the files you sent that your PC hasn't downloaded yet,
   and tap one to rename it on the server.
6. **Upload**: add files to the queue, tap one to rename it, and send them to your PC, with
   progress for each file.

From then on, the app checks the server and signs in by itself each time it starts, and
opens Home. If the tunnel ever turns the phone away (say the key was replaced), it goes back
to Connect to scan a new server code. To start over, **Delete registry from server** on the
Properties screen removes the phone from your server (once the PC has downloaded every file
it was sent), forgets everything the phone kept, and goes back to Connect. On a local server (`EXPO_PUBLIC_APP_ENV=local`) there's
no tunnel, so Connect only shows on a phone that isn't registered yet. These are the
main screens only; every screen and error state is in
[`context/prototypes/`](context/prototypes/) (see [Prototype](#prototype)).

## Tech

- **[Expo](https://expo.dev)** (SDK 58): React Native framework, with Expo Router for navigation
- **[TypeScript](https://www.typescriptlang.org)**
- **[Claude](https://claude.com/claude-code)**: built with Claude Code

## Run

```bash
npm install
npx expo start
```

## Prototype

The clickable HTML prototype is `context/prototypes/temp/index.html`. Serve it with
`python -m http.server 5500 --directory context/prototypes/temp` (or the `prototype`
entry in `.claude/launch.json`) and open `http://localhost:5500`. The yellow DEV button
opens a menu of every screen.

Screenshots live next to it, one folder per DEV-menu category (`landing/`, `register/`,
`home/`, …), each file prefixed with its category. Timed flows are saved as numbered
frames (`register-submit-01.png`, `-02`, …).

# Project Overview

Postie98 sends files from your phone to your own PC, through a server you run
yourself. There are three pieces:

- **This app** (Android, Expo): registers the phone, pairs it with a PC, and uploads files.
- **The server** (FastAPI): signs devices in, pairs them, and hands out upload links.
  File bytes go straight to cloud storage (Cloudflare R2), not through the server.
- **The desktop app**: shows the server code and the pairing QR code, and downloads the
  files sent to it.

The server and desktop app live in
[project-postie98](https://github.com/pinghsuanC/project-postie98).

See architecture & workflows in the [desktop/server repo](https://github.com/pinghsuanC/project-postie98#readme).

**Development history:** the `# History` section of
[`context/tracker/current-feature.md`](context/tracker/current-feature.md) lists every
change, newest first.

**Further reading:**
- [`CLAUDE.md`](CLAUDE.md) "How the app works": the sign-in, pairing and upload steps.
- The server repo's [Auth and pairing](https://github.com/pinghsuanC/project-postie98/blob/main/docs/auth.md)
  and [File transfer](https://github.com/pinghsuanC/project-postie98/blob/main/docs/file-transfer.md):
  the same flows from the server's side, with diagrams, what each check protects, and known gaps.
- The server's `API.md`: every route, with its status (built or planned). Not published yet.
- [`context/details/`](context/details/README.md): design and architecture decisions.

## Future features

Listed under `## Future features` in [`context/tracker/open-decisions.md`](context/tracker/open-decisions.md).

## Open decisions

Listed in [`context/tracker/open-decisions.md`](context/tracker/open-decisions.md).
