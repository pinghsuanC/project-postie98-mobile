# 1030: Session store (Zustand) and routes

Part of [1000 App](1000-app.md)

## Session store

The session from [1010](1010-app-state.md) (which lists its fields) is **one global Zustand
store**, `src/state/session.ts`. No Provider: components read it with
`useSession(selector)`, and code outside React with `getSession()` (e.g. `api/client.ts`
reading the token).

**Why Zustand over React Context:** `api/client.ts` needs the token outside React, which a
Context can't give without extra plumbing; and with a Context every reader re-renders on
any change, while a Zustand selector only re-renders on its own slice. A global store
(over `createStore` in a Provider) is simpler; tests call `reset()` in `beforeEach`.

**Rules:**
- Nothing is persisted (no `persist` middleware); storage goes through `lib/storage.ts`.
- Types that the queue's own rules need (`QueuedFile`, `UploadOutcome`) live in
  `lib/uploadQueue.ts`, not in the store, so those rules don't import the store.

## Routes

- Screen states (success, failed, errors, camera note) are states of one route, not
  routes, so Back never steps between states.
- The taskbar is on Home, Server files and Upload only (the `(taskbar)` group).
- Landing stays the entry route. Start-up moves on from it with `router.replace`, so Back
  can't return to it; when the server config is needed it replaces Landing with
  `/update-server-config` ([1100](1100-server-config.md)).
- **No `index.tsx` in sub-folders (Windows):** Expo's typed-routes generator types
  `pairing\index.tsx` as `/pairing/index` on Windows (it strips `/index` before turning
  `\` into `/`). Routing works, but `href="/pairing"` fails the type check. Name
  sub-folder screens instead (`scan.tsx`).

## Testing notes

- Routes: `renderRouter('./src/app', { initialUrl })` from `expo-router/testing-library`;
  route tests live outside `src/app/` (`src/__tests__/`), or they'd become routes.
- `@testing-library/react-native` 14: `fireEvent.press` and `act` are async; await them
  before checking the path or the render.
- jest-expo maps every `@/…` import to `src/`, so `@/assets/…` doesn't resolve in Jest;
  import assets by relative path.
