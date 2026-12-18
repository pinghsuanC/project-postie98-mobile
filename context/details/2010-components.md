# 2010: UI components

Part of [2000 UI](2000-ui.md)

The components the screens are built from: which layer each sits in, what it's for, and the
decisions and gotchas behind it. Props are in the components themselves.

## Layers

A component may use its own layer or lower, never higher.

| Folder | Layer | Holds |
|---|---|---|
| `components/ui/primitives/` | primitives | the edge and the text everything else is built from |
| `components/ui/controls/` | controls | single controls: windows, buttons, fields, lists, bars |
| `components/ui/patterns/` | patterns | pieces built from controls: popups, balloon, taskbar, file list |
| `components/pairing/` | — | `QrScanStep` and `QrCamera`, the shared QR scan (camera logic, so not `ui/`; 1080) |
| `components/dev/` | — | the testing menu (1020) |

- One component per file, test next to it (`Button.tsx` + `Button.test.tsx`).
- Screens import from `@/components/ui`; files inside `ui/` import each other by path
  (avoids import loops through the index).
- A piece used on two or more screens becomes a component; one use stays in its screen.
- **Imports point one way:** `app` → `components` → `lib` → `state` / `constants` (the
  session store may import `lib/uploadQueue`'s types). `lib/` and `state/` import nothing
  from `components/`, checked by `src/__tests__/structure.test.ts`; that's why the testing
  menu's mock data lives in `lib/dev/`.
- **Text in `ui/`:** a `ui/` component reads only the shared groups of `strings.ts` (`ui`,
  `format`, `connection`, `serverAccess`, and the Taskbar's `taskbar`), never a screen's,
  checked by `strings.test.ts`. Text Upload and Server status share is defined once there.
- **Announced changes** (polite live regions, Android): status lines, the StatusBar's
  segments, ListBox's empty text (so a search that empties the list is heard), ResultPopup's
  message, RenameDialog's error line and "Renaming…", and the waits on the server-config
  check and Pairing step 2.

## Primitives

| Component | For |
|---|---|
| **Bevel** | The 2px edge; everything with an edge uses it (raised, sunken, field, etched) |
| **Text** | All text, by role and tone ([2020](2020-typography.md)) |

- **Bevel:** two 1px lines: raised = light/dark outer, light/shadow inner; sunken and field
  the reverse; etched = shadow/light outer, light/shadow inner.

## Controls

| Component | For |
|---|---|
| **Window** | Raised box with a title bar and a padded body |
| **TitleBar** | Navy bar with the title and _ ▫ ✕ |
| **Button** | Every button: `default`, `large` (icon above the label) and `start` (taskbar) |
| **TextField** | Sunken input with its label, hint and counter |
| **ListBox** | Sunken scrolling list |
| **ProgressBar** | Navy blocks, a value or indeterminate |
| **StatusBar** | Sunken strip of `|`-separated segments, optionally the time |
| **StatusDot** | The green "connected" dot, shared by StatusBar and PropertyRow |
| **GroupBox** | Etched border with its label on the line, optionally "Soon to come" |
| **PropertyRow** | Label and value row with a fixed label column |
| **SoonTag** | The "Soon to come" tag |
| **Gif** | The image for a GIF slot ([2040](2040-gifs.md)) |
| **Icon** | Every pictogram ([2030](2030-colors.md#icons)) |

### TitleBar

- ✕ is enabled **only when the window has a close handler**; _ and ▫ are always off (no
  window minimizes).
- The _ ▫ ✕ glyphs are **drawn with views**, not typed: Atkinson Hyperlegible has no □ or ✕,
  so Android would use a fallback font. Disabled glyphs are grey with a white copy 1px
  down-right (engraved).
- **Only an enabled button gets a `hitSlop`** (to reach 44px): the 16px buttons sit 2px
  apart, so a 15px slop on each overlapped its neighbours by 28px, and a disabled _ or ▫
  could take a tap meant for ✕. A disabled button is hidden from screen readers: it does
  nothing, so it's no stop. Tests reach one with `includeHiddenElements: true`.
- The title is one screen-reader header and wraps when it's long; the buttons stay at the
  top.

### Button

- **Pressed:** the bevel sinks and the content moves `sizes.pressShift` (1px) by
  `transform`; padding never changes, so a press never resizes the button.
- **Disabled:** the `disabled` tone plus `accessibilityState.disabled`. Touch target ≥ 44×44.
- **Give a `large` button a width** (its style, or a parent that stretches it): an
  auto-width large button with an icon stretched down the screen on Android (Pairing step 1,
  [1080](1080-pairing.md)). Home's stretched button never had it (1060).
- **`start` fills the taskbar's height** (decided 2026-11-28, after seeing it on the
  phone): the touchable and the face both grow, navigation area included, with the bar's
  2px padding around them, and the label and gear centred in the whole button. The touchable
  must size like the face, or its touch area spans the whole taskbar.

### TextField

- The filter runs on every change, typing and paste, then the text is cut to the limit. The
  native `maxLength` is **not** set: it would cut a paste before the filter could drop
  characters.
- Length counts characters (`Array.from`), not UTF-16 units.
- A search field hides its visible label; the label is still what screen readers hear.

### ListBox

- Fixed height, scrolling inside a scrolling screen (`nestedScrollEnabled`). The list is a
  `list` role, not one accessible item, so each row stays its own stop. Its empty text also
  carries the loading and error lines.
- **`packed` drops the gap between rows** (2026-12-15). FileList packs whenever its rows can
  be tapped: a tappable row is already 44px tall, and the gap made Upload's one-line rows
  about 52 apart, nearly twice what they were.

### StatusBar

The segments are one screen-reader stop ("a, b, c") and a polite live region. The time is
drawn last as its own stop with **no** live region, so the minute ticking over isn't
announced. The bars between segments are hidden from screen readers.

### GroupBox, PropertyRow and SoonTag

- GroupBox `soon` greys its label and adds the SoonTag; label and tag are one header for
  screen readers. It doesn't grey its children: the screen gives them the `disabled` tone.
- PropertyRow: label and value are one stop ("Name, friend"); an action stays its own.
- The Unknown / N/A rule for missing values is Properties' ([1110](1110-properties.md)),
  not a component: a `PropertySheet` was planned and dropped, as only Properties needed it.

### Gif and Icon

- **Gif** takes a slot, never a URL or file. It is decorative, so it's hidden from screen
  readers; tests query it with `includeHiddenElements: true`.
- **Icon** is SVG through `react-native-svg` (in Expo Go), drawn in `currentColor`, and
  hidden from screen readers: the button's label says it all.

## Patterns

| Component | For |
|---|---|
| **Dialog** | Modal message popup: `error`, `info` or `warning`, one or two buttons, optional code and details |
| **RenameDialog** | Modal popup to rename a file (1070) |
| **ConfirmWindow** | Inline, non-modal question with two buttons; can't be closed |
| **ResultPopup** | Landing's result over the terminal, hanging off-screen |
| **Balloon** | Pale-yellow speech bubble with stepped corners and a tail |
| **Terminal** | The POSTIE98.EXE black window with a blinking cursor |
| **Taskbar** | Bottom strip with the Properties "Start" button, in the `(taskbar)` layout |
| **Notice** | One-line warning: icon and bold text |
| **FileList** | The file list on Server status (1070) and Upload (1090) |
| **SearchField** | The search field above a file list |

### Dialog

- **A full-screen overlay, not RN's `Modal`**: a `Modal` is its own native window, above
  the DEV button. The overlay sits on `layers.dialog`, below the DEV button. No dimming. The
  overlay, centred window and button row are shared with RenameDialog (`popupStyles.ts`).
- ✕ is the secondary button, or the primary when it's alone. `disabled` turns off both
  buttons and the ✕, for a confirm whose request is running.
- **Focus goes to the primary button on mount**, and only on mount, through
  `AccessibilityInfo.sendAccessibilityEvent(ref, 'focus')` (`setAccessibilityFocus` is
  deprecated). A screen that swaps one
  Dialog's content (Properties: confirm → error) gives it a `key` per outcome, so the new
  message is a new Dialog and is announced.
- **`code` and `details`** show under the message in a sunken `mono` box, each row only
  when given (neither: no box); the caller decides. Same shape as `ApiError(status,
  detail)`; the caller turns a 422 list into text first.
- The error icon is drawn with views, not an `Icon` (2030 Icons).

### Dialog notes

#### Dialog and screen readers

The window has `accessibilityViewIsModal`, but that's iOS only. On Android the overlay
blocks touches while TalkBack can still reach the screen behind, so **a screen showing a
popup sets `importantForAccessibility="no-hide-descendants"` on its own content** while it's
open, and takes Android's Back through `usePopupBack`, never a bare `BackHandler`. Exception:
where Back already does what the popup's button does, the screen leaves Back to the stack
(Pairing step 2's error, whose Back returns to step 1, 1080). RenameDialog follows the same
rule.

#### Android's Back: `usePopupBack` and `useHoldBack`

- **`usePopupBack`** is the one way a popup takes Back: only while the popup is open **and**
  its screen is focused. A screen under a Stack stays mounted when another opens on top, so
  the old `BackHandler` effect kept taking Back from the screen on top (Back on Properties
  did nothing while Upload or Server status had a popup open). While open and focused it
  also counts the popup in the session ([1010](1010-app-state.md) `openPopups`), which turns
  the Taskbar off.
- **`useHoldBack`**, beside it: while active and focused, Back does nothing. It closes
  nothing and counts no popup, so the Taskbar stays. Used by Server config's checking look
  (1100).

### RenameDialog

Chosen over giving `Dialog` a content slot (2026-12-14): a rename is a small form (typed
text, an OK that is sometimes off, a busy look), and `Dialog` stays a message box. Focus goes
to the field (opening the keyboard), not to OK. Its rules are 1070's.

### Balloon and ResultPopup

Neither has a direct React Native equivalent (a 9-slice image was the first idea):
- **Balloon** draws one SVG behind its text, sized from the text's `onLayout`: a stepped
  outline (corners stepped in by 2px three times, as the prototype's clip-path) and a tail
  that opens the body's bottom edge. It draws nothing until measured, and a layout at the
  same size keeps the old size object, so it doesn't redraw on every pass. TalkBack reads it
  as one text item.
- **ResultPopup** hangs off-screen by an offset from `theme.ts`, with its content centred in
  the visible part.

### Taskbar

- **A fixed height**, not a minimum: with an open-ended height, Yoga let the growing start
  button stretch the bar over the whole screen (seen on the phone; Jest doesn't lay out, so
  a test pins the fixed height).
- **It reaches the screen's bottom edge:** it grows by the bottom inset (Android's
  navigation buttons or gesture bar) and its grey fills it. The root layout pads only the
  top, left and right; the root Stack pads each screen's content by the bottom inset, except
  the `(taskbar)` group's. **The inset belongs to each screen, not to a spacer under the
  Stack:** a route-dependent spacer appeared the moment Properties was pressed, while Home
  was still showing, and squeezed its taskbar for the length of the transition.
- **Off while a popup is open** (`usePopupBack` above, 1010 `openPopups`), so a popup
  can't be left open under Properties.

### FileList

- Names are cut to 20 characters ("…"). Each row is one screen-reader stop: a server row
  with the full name and the detail line, an upload row with its name, size and status.
- A tappable row (rename) is a button at least 44px tall; on Upload only a queued row's
  name and size are, and its ✕ stays its own button.
- **Upload rows:** the percent sits in a fixed-width box so the size doesn't move as the
  number grows; past 1.5× system text the box grows instead of wrapping. The row's mini
  progress bar was removed (2026-11-18): at 40px its 20 blocks didn't fit and it looked
  empty. No "Sent ✓" or "Too large" rows: sent files leave the queue and too-large ones
  never join.

## Testing menu

Shown in `local` / `dev`, hidden in `prod` ([1020](1020-environments.md#testing-menu)).
- **DevButton**: floating yellow button, a 44px touch area around a small face. It is placed
  by the safe-area insets as well as its margin, since absolute positioning ignores the
  root view's padding and it would sit under Android's gesture bar. `zIndex` **and**
  `elevation` keep it above screens and popups: Android orders by `elevation`.
- The dev components reuse `Window`, `Button`, `Bevel` and `Text` from `ui/` and add
  nothing to it.
