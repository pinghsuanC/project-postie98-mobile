# 2020: Typography

Part of [2000 UI](2000-ui.md)

Text is styled by **role** (what it's for), never per screen. Colour is a separate
**tone** that combines with any role. Sizes live in `theme.ts`.

## Roles

| Role | Used for | Font |
|---|---|---|
| `title` | Window title bars | **Silkscreen** |
| `action` | Button labels, taskbar (`actionLarge` for big buttons) | **Silkscreen** |
| `body` | Prompts, messages, file names, dates; popup headings and the greeting in **bold** | **Atkinson Hyperlegible** |
| `label` | Field, property and group labels, Dialog details, Balloon text (*italic*) | **Atkinson Hyperlegible** |
| `caption` | Fine print, hints, counters, status bar, file-list detail line | **Atkinson Hyperlegible** |
| `mono` | Technical values: device ID, server address, checksums | Courier Prime |
| `terminal` | POSTIE98.EXE terminal | VT323 |

**Tones:** `normal` · `muted` · `success` · `error` · `disabled` · `inverse` (white, on the
title bar) · `terminal` (colours in [2030](2030-colors.md#text-tones)). E.g. an error
message is `body` + `error`.

## Fonts (all SIL OFL 1.1, free to bundle)

1. **Silkscreen**: `title` and `action` only ("chrome": title bars and buttons). Letter
   spacing **−0.08em** (scales with size). It draws only capital letters; the text itself
   stays mixed case. Never use it for data (names, files, IDs): case must stay visible.
   No italics, no bold.
2. **Atkinson Hyperlegible**: `body`, `label`, `caption` (the "message font"). Clearest
   look-alikes (`I`/`l`/`1`, `O`/`0`), real italic and bold. Picked for now; to switch,
   change the message font in `theme.ts`, the font map `useFonts` loads
   (`components/ui/fonts.ts`) and the font package. Runners-up from the trial:
   **IBM Plex Sans** (more "old computer", narrower) and **Inter** (more modern).
3. **Courier Prime**: `mono` only.
4. **VT323**: `terminal` only.

Rejected as the main font: Pixelify Sans (fake italics blur), Silkscreen everywhere (all
caps, too wide for messages), DotGothic16.

**Chinese / Japanese:** none of the fonts above have CJK characters; Android falls back to
its system CJK font (looked fine in the trial). Optional later: a pixel CJK fallback for
Silkscreen (Cubic 11 / 俐方體11號, or Fusion Pixel Font) and Noto Sans TC for messages.
CJK fonts are 5–20 MB each, so only if Chinese UI or names are common.

Ship each font's licence (the `@expo-google-fonts` packages include it).

## Rules

- Screens never set `fontSize`, `fontFamily` or text colour: `<Text variant tone>`. `Text`
  has no `style` prop, so they can't.
- Names (user, device, PC, file) are `body` / `label`; technical values are `mono`.
- At most two sizes in one window.

## Gotchas

- **Bold and italic are separate font files**, message font only. Android doesn't fake bold
  for a custom font, so bold loads Atkinson Hyperlegible 700. Italic (Home's quote) is the
  real italic file. With both, bold wins: no bold italic is loaded.
- **Text scales up to 200%** with the system font size (`maxFontSizeMultiplier` 2.0, raised
  from 1.5 on 2026-12-16). The Share screen's placeholder uses React Native's own `Text`,
  so it isn't capped.
- **The `disabled` shadow** is 1px down and right, white, with radius 0.01: Android draws
  nothing at 0.
- **A font that fails to load** doesn't hang the splash screen: the app carries on with
  system fonts.
