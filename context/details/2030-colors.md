# 2030: Colour palette

Part of [2000 UI](2000-ui.md)

One fixed light palette, defined only in `theme.ts` and used **by name**, never by hex.
No dark mode (`app.json`: `userInterfaceStyle: "light"`).

## Surfaces

| Name | Hex | Used for |
|---|---|---|
| `desktop` | `#008080` | Teal background behind all windows |
| `face` | `#c0c0c0` | Windows, buttons, taskbar, status bar |
| `field` | `#ffffff` | Text fields, list boxes, the progress bar's trough |
| `tooltip` | `#ffffe1` | Speech bubble, "Soon to come" tag |
| `terminal` | `#000000` | Terminal (GIFs have no background, 2040) |

## Bevels and title bars

| Name | Hex | Used for |
|---|---|---|
| `bevelLight` | `#ffffff` | Light edge of a bevel |
| `bevelShadow` | `#808080` | Inner shadow, group-box border |
| `bevelDark` | `#000000` | Dark edge of a bevel |
| `titleBar` | `#000080` | Title bars, progress blocks |
| `titleText` | `#ffffff` | Text on the title bar |

## Text tones

| Name | Hex | Used for |
|---|---|---|
| `text` | `#000000` | Normal text |
| `muted` | `#444444` | Labels, hints, fine print |
| `success` | `#005000` | "Registered!", connected statuses, the green "connected" dot |
| `error` | `#a00000` | Error lines, a Failed upload row, the Dialog's error icon |
| `disabled` | `#808080` + `disabledShadow` `#ffffff` 1px shadow | Disabled controls (engraved) |
| `terminalText` | `#c0c0c0` | Terminal text |

**Contrast:** `success` is `#005000` (decided 2026-11-16, replacing `#008000`, which was
~2.8:1 on `face`, below the 4.5:1 normal text needs): ~5.4:1 on `face` and ~10:1 on white.
`error` on grey just passes (~4.6:1). `disabled` is low on purpose; it's always paired with
`accessibilityState.disabled`.

## Icons

- Most icons are one-colour line drawings in the current text colour, so they grey out with
  a disabled button. The search icon is one of them.
- `warning` (yellow `#ffff00` triangle, black outline and !) and `info` (navy `#000080`
  disc, white i) keep their own colours, `iconWarning` and `iconInfo`, whatever the tone.
- The Dialog's error icon is drawn with views: a red disc in `error`, a black 1px edge and a
  white ✕ (2010 Dialog).
- No emoji icons: they look different on every phone.

## Testing menu only

`devBanner` `#800000` (DEV ONLY banner), `devButton` `#ffff00` (DEV button), kept in a
separate `devColors` used only by `src/components/dev/`.
