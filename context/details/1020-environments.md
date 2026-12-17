# 1020: Environments and the testing menu

Part of [1000 App](1000-app.md)

The dev menu is useful for real-life testing, so it follows a named environment instead
of `__DEV__` (which hides it in every installed build).

## Variables

Both need the `EXPO_PUBLIC_` prefix to reach the app, are public (readable from the APK),
and are read **only** in `src/constants/config.ts`. Set them in `.env` locally (and, once
EAS builds start, in each `eas.json` profile's `env` block); `.env*` stay gitignored, with a
committed `.env.example`.

| Variable | Meaning | Example |
|---|---|---|
| `EXPO_PUBLIC_APP_ENV` | Which environment this build is | `local` · `dev` · `prod` |
| `EXPO_PUBLIC_API_BASE_URL` | Server address | `http://192.168.1.20:8000` |

| `APP_ENV` | Used for | Server | Testing menu |
|---|---|---|---|
| `local` | Your phone + `npx expo start` | Your PC on the LAN | Shown |
| `dev` | Builds for real-life testing | Dev server | Shown |
| `prod` | Release builds | Production server | **Hidden** |

- **A missing or unknown `APP_ENV` is `prod`**, so a build with no value hides the menu
  rather than showing it.
- `APP_ENV` also decides whether the Cloudflare Access values are required: everywhere but
  `local`, where the phone talks to uvicorn directly ([1100](1100-server-config.md)).
- **The address is read through `apiBaseUrl()`**, not a constant, so a missing value fails at
  the call that needs it (start-up shows Server unreachable) instead of when the module loads.

### Local server address (found 2026-11-16)

- **Use the PC's LAN address**, e.g. `http://10.0.0.247:8000`, also from the Android
  emulator. In Expo Go 58, `fetch` to the emulator alias `http://10.0.2.2:8000` never
  opened a connection (it timed out after 10 s), though the emulator's shell reached it;
  the LAN address works, as it does for Metro. Cause not found.
- Uvicorn's `0.0.0.0` is where it listens, not an address to connect to.
- **What wins:** a variable already set in the terminal, then the `.env` files for the
  command's mode, first listed wins. Development (`npx expo start`): `.env.development.local`,
  `.env.local`, `.env.development`, `.env`. Production (`npx expo export`, release builds,
  EAS Build): `.env.production.local`, `.env.local`, `.env.production`, `.env`. So the
  uncommitted `.env.production` is only read by production builds (Expo SDK 58 docs).
  After a change, restart with `npx expo start -c` in a fresh terminal. To see the value
  actually used, search the bundle Metro serves for `EXPO_PUBLIC_API_BASE_URL`.
- A real phone over Wi-Fi couldn't reach the PC (2026-11-16: same subnet, ping worked,
  firewall allowed Python; not solved). `adb reverse tcp:8000 tcp:8000` over USB with
  `http://127.0.0.1:8000` avoids the network.

## Testing menu

`DevMenu` and `DevButton` ([2010](2010-components.md)).

- **Only navigates:** never skips sign-in, never shows secrets (key, token, presigned
  URLs), never changes server data. That's what makes it safe in tester builds.
- **Not security:** hiding it in `prod` keeps the app clean; it protects nothing.
- Visually distinct: DEV banner, yellow button (`devColors`, [2030](2030-colors.md)).
- `/dev` exists in `prod` too (every file in `src/app/` is a route); there it redirects to
  Landing.
- **States never reach a release build:** `useScreenState` is always `undefined` in `prod`,
  so no deep link can put one in a test state. A state changes only what the screen shows:
  never the session store, secure storage or the server.
- **Landing has no states:** it always runs the real start-up from the menu (the
  prototype's three extra Landing buttons were dropped).
- **Entries `push`**, so Back returns to the menu. **The DEV button resets** the root Stack
  to `/dev` alone (also from nested stacks like `pairing/`), so Back from the menu leaves
  the app instead of returning to where the tester was. `router.dismissAll()` only clears
  the closest stack, so the reset is a `RESET` at the root Stack, and in this Expo Router
  version a `RESET` needs the Stack's complete state (`key`, `routeNames`, `stale: false`,
  …): copy the Stack's own state and swap its routes. Unregister uses the same reset
  ([1055](1055-unregister.md)).
- **Tests:** Jest has no `APP_ENV`, so `config.ts` is `prod`. Mock `SHOW_TESTING_MENU` with a
  getter added by `Object.defineProperty`: an object spread would copy the getter's value
  once, when the mock is made.
