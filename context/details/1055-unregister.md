# 1055: Unregister (Delete registry from server)

Part of [1000 App](1000-app.md)

The phone removes itself from the server and forgets everything it stored, then starts over
at Server config ([1100](1100-server-config.md)). It is the **Delete registry from server**
button on Properties ([1110](1110-properties.md)). Screenshots (from a phone):
`context/prototypes/properties/properties-delete-confirm.png` (the confirm) and
`properties-delete-files-waiting.png` (the 409 error).

## The route

`POST /auth/unregister`; its answers are in the server's `API.md` and `docs/auth.md`
"Unregister". The 409 is on purpose: any file the phone sent or receives that is still
`pending` or `uploaded` keeps the device registered until every file is `downloaded` or
`deleted`.

## Flow

Decided with the user, 2026-12-13.

```
Properties: Delete registry from server (enabled only when the phone has a device_id)
 └─ confirm Dialog, kind "warning": [Yes] [No]
     ├─ No / ✕ / Android Back → closes, nothing happens
     └─ Yes → Yes and No disabled → POST /auth/unregister
         ├─ 200, or 403 (already revoked) → forget everything (below) → Server config
         ├─ 409 → error Dialog: files still waiting, try again later
         ├─ unreachable (network, timeout, 5xx) → error Dialog
         ├─ Cloudflare refused (1100) → error Dialog, the shared message
         └─ any other error (401, 422) → error Dialog with code and details
```

- **403 forgets as 200 does:** the server already revoked the phone, so it can never log in
  again; forgetting beats being stuck.
- **Only the server's 403 counts:** a Cloudflare refusal (1100) never wipes the phone.
- **Nothing on the phone is deleted on any other answer**, so a failed call never leaves a
  phone that the server still knows but that can't log in any more.
- The confirm says what will be forgotten: the phone, its key and the server code, and that
  the server code must be scanned again.

## Forget everything

It clears the device (`device_id`, names, private key), the Cloudflare values (in storage and
in the API client's memory), the session, and the "server config done this launch" flag, so
Landing asks for the server code again.

- **The Cloudflare values go too**, unlike a 404 at start-up (1010), which keeps them because
  they belong to the tunnel: the user asked to delete the registry, and the phone then starts
  exactly as a new one does, at the server-config scan.
- **Storage is cleared with `Promise.allSettled`:** after the server has let the phone go, a
  failing secure-store delete doesn't stop the rest. If one does fail, the next start-up
  finds a `device_id` the server revoked, its challenge gets 403, and Landing goes to
  Register.
- **Reset the whole history, don't `replace`** (found in review): done resets the history to
  Server config with `useResetHistory()` (the DEV button's reset, 1020). `router.replace`
  only swaps Properties, so the Home that opened it would stay in the `(taskbar)` stack
  underneath, and Android Back from Register (reached after the scan and Landing, all by
  `replace`) would land on it with an empty session.
