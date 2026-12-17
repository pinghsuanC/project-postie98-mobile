# 2010: UI components

Accepted, implemented · 2026-11-12 (first components 2026-11-14, TextField and Dialog 2026-11-15, Home's components 2026-11-16) · updated 2026-11-29 (the tables match what's built), 2026-12-14 (RenameDialog), 2026-12-15 (ListBox `packed`, FileList upload rows tappable; popups take Back through `usePopupBack`, Taskbar `disabled`), 2026-12-16 (shared text in `strings.ui`, live regions; StatusBar `time`, unused props removed; SearchField, StatusBar's segment type in `lib/`; TitleBar header and hidden disabled buttons, `useHoldBack`; tables, layer tree and notes match the code) · Part of [2000 UI](2000-ui.md)

**Built:** `Bevel`, `Text`, `TitleBar`, `Window`, `Button`, `Gif`, `Terminal`, `ResultPopup`
(2026-11-14), `TextField`, `Dialog` (2026-11-15), `Icon`, `Balloon`, `ConfirmWindow`,
`Taskbar` (2026-11-16), `ListBox`, `FileList`, `StatusBar`, `ProgressBar`, `Notice`
(2026-11-17), `GroupBox`, `PropertyRow`, `SoonTag`, `StatusDot` (2026-11-28), `RenameDialog`
(2026-12-14), `SearchField` (2026-12-16), exported from
`src/components/ui/index.ts`; `DevMenu`, `DevButton` in `src/components/dev/` (2026-11-14);
`QrCamera`, `QrScanStep` in `src/components/pairing/` (2026-11-17, 2026-11-22). Every
component planned here is built, except Dialog's `loading` kind and ListBox selection (see
their rows); `PropertySheet` was dropped (As built 2026-11-28).

The tables below are the components as they are now; the "As built" sections keep the
history of how each one got there.

Every component the screens are built from: layers, folders, props and states.

## Layers

A component may use its own layer or lower, never higher.

```
src/components/
├── ui/
│   ├── primitives/   Bevel, Text
│   ├── controls/     Window, TitleBar, Button, TextField, ListBox, ProgressBar,
│   │                 StatusBar, StatusDot, GroupBox, PropertyRow, SoonTag, Gif, Icon
│   ├── patterns/     Dialog, ConfirmWindow, ResultPopup, Balloon,
│   │                 Terminal, Taskbar, Notice, FileList, RenameDialog, SearchField
│   │                 (+ popupStyles.ts: the overlay both popups share)
│   ├── fonts.ts      the font files `useFonts` loads (the root layout imports it)
│   └── index.ts      re-exports all of ui/
├── pairing/          QrCamera, QrScanStep (camera logic, not ui/; 1080, 1100)
├── dev/              DevMenu, DevButton (testing menu, see 1020)
└── Placeholder.tsx   temporary stand-in for screens not built yet (Share)
```

- One component per file, test next to it (`Button.tsx` + `Button.test.tsx`).
- Screens import from `@/components/ui`; files inside `ui/` import each other by path
  (avoids import loops through the index).
- A piece used on two or more screens becomes a component; one use stays in its screen.

## Primitives

| Component | Owns | Props |
|---|---|---|
| **Bevel** | The 2px edge; everything with an edge uses it | `kind`: `raised` · `sunken` · `field` (sunken, white inside) · `etched` (group box) |
| **Text** | All text | `variant` (role), `tone`, `bold` ([2020](2020-typography.md)) |

## Controls

| Component | Owns | Props / states |
|---|---|---|
| **Window** | Raised face box + `TitleBar` + padded body | `title`, `onClose?` |
| **TitleBar** | Navy bar, title, _ ▫ ✕ | ✕ is enabled **only if `onClose` is passed**, otherwise greyed out; _ and ▫ are always greyed out (no window minimizes). The title is a header and wraps; greyed-out buttons are hidden from screen readers and get no touch slop |
| **Button** | Bevel, press, disabled, icon | `variant`: `default` · `large` (icon above label) · `start` (taskbar). **Pressed:** bevel sinks, content moves `sizes.pressShift` (1px) via `transform`, padding never changes (no resize). **Disabled:** `disabled` tone + `accessibilityState.disabled`. Touch target ≥ 44×44. **Width:** give a `large` button a width (its `style`, or a parent that stretches it): an auto-width large button with an icon stretched down the screen on Android (Pairing step 1, 1080) |
| **TextField** | Sunken input, label, hint, counter | `label`, `labelHidden?` (label read by TalkBack only), `value`, `onChangeText`, `placeholder?`, `editable?`, `hint?`, `maxLength?` (`n/max`), `filter?` (runs on type and paste, before the length limit), `icon?` (before the text), `suffix?` (after the text, e.g. a kept extension), `autoFocus?` |
| **ListBox** | Sunken scrolling list | `items`, `keyOf`, `renderRow`, `emptyText`, `packed?`, `testID?`. Planned, not built: `selectedId?`, `onSelect?`, a selected row in `titleBar` / `titleText` |
| **ProgressBar** | Navy blocks | `value?` (none = indeterminate), `size`: `default` · `mini` |
| **StatusBar** | Sunken strip, `|`-separated | `segments` (`StatusSegment[]`, from `lib/statusSegments.ts`), `time?` (the clock) |
| **GroupBox** | Etched border, label on the line | `label`, `soon?` (greyed + "Soon to come" tag) |
| **PropertyRow** | Label/value row, **fixed 72px label column** | `label`, `value`, `mono?`, `dot?` (the green "connected" dot after the value), `action?` |
| **Gif** | Image for its slot this session | `slot` (never a URL), `size`: `small` · `large` · `half` · `popup`. Shows the slot's local GIF; session picks from the server aren't built yet, so there's no URL to fall back from. `expo-image` ([2040](2040-gifs.md)) |
| **Icon** | All pictograms | `name`: `globe` · `monitor` · `camera` · `folder` · `retry` · `gear` · `warning` · `info` · `search` · `close`; `size`: `default` · `start` · `dialog`; `tone?` ([2030 icons](2030-colors.md#icons)). The Dialog's error icon isn't an `Icon` yet: it's drawn with views (As built 2026-11-15) |

## Patterns

| Component | What it is |
|---|---|
| **Dialog** | Modal popup. `kind`: `error` · `info` · `warning` (built). Not built: `loading` (Gif instead of icon, no buttons, ✕ disabled, closed by the app), planned for Sharing's "Please wait" popup. `disabled` turns off both buttons and the ✕. `heading` (default "Error"), `message`, optional `code` / `details`, `primary`, optional `secondary`. ✕ = secondary, or primary if alone. Focus on primary; `accessibilityRole="alert"` |
| **RenameDialog** | Modal rename popup on the Dialog's overlay (`popupStyles`): "Rename file", a TextField with the name without its extension, the extension as a muted `suffix`, OK / Cancel. `fileName`, `onSubmit(stem)` (trimmed), `onCancel` (Cancel and ✕), `busy?` (greyed field, "Renaming…", OK / Cancel / ✕ off), `error?` (error-tone line under the field). OK off while the name is blank or unchanged. The field filters to what the server accepts and holds 255 characters (1070) |
| **ConfirmWindow** | Inline (non-modal) question: prompt, optional note, two buttons |
| **ResultPopup** | Landing result over the terminal: Gif, message, optional button, title-bar buttons disabled; `offset` hangs it off-screen, content centred in the visible part |
| **Balloon** | Pale-yellow speech bubble, pixel-stepped corners, tail pointing down. `title`, `label?`, `text` |
| **Terminal** | POSTIE98.EXE black window, blinking cursor. `lines` |
| **Taskbar** | Bottom strip with the Properties "Start" button; lives in the `(taskbar)` layout (Home in every look, Server files, Upload) |
| **Notice** | One-line icon + text (e.g. bold warning) |
| **FileList** | ListBox of files, name cut to 20 chars. Server variant: name over "size · type · Uploaded when · status". `onPressRow?(id)` makes each server row a button at least `sizes.touchTarget` tall (`rowHint?` for screen readers). Upload variant: name · size, then ✕ (queued), % (sending), Waiting or Failed; `onPressRow?(id)` makes a queued row's name and size a button (the ✕ stays its own) |

The **Unknown** (exists, not known) / **N/A** (doesn't exist) rule for missing values,
first planned as a `PropertySheet` pattern, lives in `lib/properties.ts` (1110).

### Dialog `code` and `details`

```tsx
<Dialog kind="error" message={strings.register.serverError}
        code={error.status} details={error.detail} primary={{ label: 'OK', onPress }} />
```

- `message` is a plain sentence from `strings.ts`; `code` / `details` show below it in a
  sunken `mono` box, **each row only when given** (neither → no box). The caller decides,
  e.g. hide details on pairing errors.
- Same shape as `ApiError(status, detail)`. `api/client.ts` turns FastAPI's 422 list into
  text first.

## Testing menu

Shown in `local` / `dev`, hidden in `prod` ([1020](1020-environments.md)).
**DevMenu**: `/dev` screen built from a `DEV_ROUTES` list. **DevButton**: floating yellow
button above popups.

As built (2026-11-14), details in [1020](1020-environments.md#as-built-2026-11-14):

- **DevMenu**: `ScrollView` on the desktop teal; maroon `devBanner` strip with "DEV ONLY";
  one `Window` per section (title-bar buttons all disabled); `Button`s two per row in equal
  `flex: 1` cells, an odd last one alone on its row and full width; `minHeight:
  sizes.devMenuButtonHeight` so a row's two buttons match; footer caption.
- **DevButton**: `onPress` prop (the root layout passes the history reset). A `Pressable`
  of at least `sizes.touchTarget` square, absolutely placed bottom-right (offset
  `spacing.md` plus the safe-area insets, since absolute positioning ignores the root
  view's padding and would sit under Android's gesture bar), with a raised
  `Bevel` filled `devButton` yellow in its corner, so the touch area is 44px while the face
  stays small. `zIndex` and `elevation` (`layers.devButton`, 1000, in `theme.ts`) keep it
  above screens and popups (Android orders by `elevation`).
- `devColors` are used only in `src/components/dev/`; the dev components reuse `Window`,
  `Button`, `Bevel` and `Text` from `ui/` and add nothing to it.

## As built (2026-11-14)

Props added while building, beyond the tables above:

- **Bevel**: `style` (outer box: size, position), `innerStyle` (padding, layout inside the
  edge), `fill` (overrides the kind's colour, e.g. black for a terminal). Two 1px
  lines: raised = light/dark outer, light/shadow inner; sunken and field = the reverse;
  etched = shadow/light outer, light/shadow inner.
- **Text**: `align`; other `Text` props pass through (e.g. `numberOfLines`,
  `accessibilityRole`). No `style` prop, so screens can't set size or colour.
- **Window**: `style` (size, position), `bodyStyle` (body padding/layout).
- **TitleBar**: enabled buttons get a `hitSlop` so their touch area reaches 44px; disabled
  ones get none and are hidden from screen readers (As built 2026-12-16). The _ ▫ ✕
  pictograms are **drawn with views**, not typed: Atkinson Hyperlegible has no □ or ✕, so
  Android would use a fallback font. Sizes are `sizes.titleGlyph` in `theme.ts`; disabled
  glyphs are grey with a white copy 1px down-right (the engraved look).
- **Button**: `icon` (any node; `Icon` has since been built), `style` (e.g. a fixed width). Pressed
  state is tracked with `onPressIn` / `onPressOut`.
- **Gif**: shows the slot's local file from `assets/gifs/` (`lib/gifs.ts` `localGif()`)
  straight on the screen, no frame or background (2026-11-16); a slot with no file keeps its
  size, empty. Wrapped in a view hidden from screen readers
  (decorative); tests query it with `includeHiddenElements: true`.
- **Terminal**: `lines`, `style`. Cursor blink period `motion.cursorBlinkMs` in `theme.ts`.
- **ResultPopup**: `title`, `slot`, `message`, `button?: { label, onPress }`, `offset?`,
  `style`. Positioned absolutely; `offset` sets `right: -offset` and pads the body's right
  side by the same amount. Landing's per-popup values are `landingPopups` in `theme.ts`
  (`offsetRight`, `shiftY` from the screen's vertical centre).
- **Fonts**: `src/components/ui/fonts.ts` maps family names to font files; the root layout
  loads it with `useFonts`.

## As built (2026-11-17, Upload part 1)

- **StatusBar** (controls): `segments: { text, dot? }[]`, `time?`. A sunken Bevel, segments right
  aligned in caption text with muted `|` between them; `dot` adds the green
  (`success`, `sizes.statusDot`) "connected" dot after the text. The segments are one
  screen-reader stop, read as "a, b, c" (`strings.ui.statusBarLabel`), and a polite live
  region. `time` (Upload's and Server status's clock, 2026-12-16) is drawn last, after a bar,
  as its own stop with no live region, so the minute ticking over isn't announced. The bars
  are hidden from screen readers.
- **FileList**, upload variant (`variant="upload"`, `files: UploadRow[]`, `onRemove`):
  `UploadRow` = `{ id, name, size, status: queued | waiting | sending | failed, progress? }`.
  One line: name (cut) · size (muted) · then ✕ (queued only; the `close` Icon in a
  pressable labelled "Remove name", 44px target), `%` for sending (rounded down, right-aligned
  in a box at least `sizes.uploadRowPercent` wide, so the size doesn't move as the number grows;
  with system text past 1.5× the box grows instead of wrapping, 2026-12-16),
  "Waiting" (muted), "Failed" (bold, error). The row's `mini` ProgressBar was removed on
  2026-11-18: at 40 px its 20 blocks didn't fit and it looked empty; the `mini` size stays
  on ProgressBar.
  Name, size and status are one screen-reader stop; the ✕ is its own button. "Sent ✓" and
  "Too large" rows aren't used: sent files leave the queue and too-large ones never join.
- **ConfirmWindow**: `note?`, a muted caption under the prompt.
- **Icon**: `folder` (Add…) and `close` (a row's ✕), 24-unit line icons.

## As built (2026-11-17, Pairing step 1)

- **ProgressBar** (controls): `value?` (0–1, clamped; announced as `{ min: 0, max: 100, now }`),
  `size`: `default` · `mini`. A `field` Bevel with `sizes.progressBar.blocks` (20) slots;
  filled ones are `titleBar` navy. No `value`: indeterminate, a run of `run` (5) blocks moves
  one slot every `motion.progressStepMs` and wraps. `accessibilityRole="progressbar"`.
- **Notice** (patterns): `text`. The `warning` Icon and bold body text in a row. Only
  warnings so far.
- **Icon**: `camera` (line icon, tone colour), `warning` (yellow triangle, black outline and
  !) and `info` (navy disc, white i), which keep their 2030 colours (`iconWarning`,
  `iconInfo`) whatever the tone. Size `dialog` (`sizes.icon.dialog`, 32, as the Dialog's error
  icon).
- **Dialog**: `kind="info"` (the `info` Icon), and `title?` for title-bar text that differs
  from the heading (Pairing: "Camera" over "Camera access").
- **QrCamera** is not a `ui/` component: it lives in `components/pairing/` (1080).

## As built (2026-11-28, Properties)

- **SoonTag** (controls, new): the "Soon to come" tag (`strings.ui.soon`): `tooltip` fill,
  1px `bevelDark` edge, bold caption, `alignSelf: 'flex-start'`. Used by GroupBox `soon`
  and beside Properties' disabled Delete registry button.
- **GroupBox** (controls): `label`, `soon?`, `children`. An `etched` Bevel; the label sits
  over the top line on a `face` background, absolutely placed, with the root padded down so
  it doesn't overlap the content above. `soon` greys the label (`disabled` tone) and adds the
  SoonTag. Label (and tag) are one `header` for screen readers ("Storage, Soon to come",
  `strings.ui.soonLabel`).
  It doesn't grey its children: the screen gives them the `disabled` tone itself.
- **PropertyRow** (controls): `label`, `value`, `mono?`,
  `dot?` (the StatusBar's green connected dot), `action?` (any node, e.g. a Button). Label
  `label` role, muted, in a fixed `sizes.propertyLabelWidth` (72) column; value `body` or
  `mono`. Label and value are one accessible stop (`strings.ui.propertyRow.label`: "Name,
  friend"); the action stays its own stop.
- **Button**: `hint?`, the button's `accessibilityHint`, read after the label. Properties'
  disabled Delete registry button has `hint` "Soon to come", and hides the SoonTag drawn
  beside it from screen readers, so the tag is heard once, with its button.
- **StatusDot** (controls, new): the green "connected" dot (`success`, `sizes.statusDot`,
  round), a plain view with `testID?`. StatusBar segments (`dot`) and PropertyRow (`dot`)
  both draw it, so its look is defined once.
- **PropertySheet** is not a component: only Properties uses it. Its Unknown / N/A rule
  lives in `lib/properties.ts` (`orUnknown`, `orNotApplicable`), see 1110.

## As built (2026-11-22, Server config)

- **QrScanStep** (`components/pairing/`, not `ui/`: it holds camera logic): the whole QR scan
  of Pairing step 1 (1080), shared with the server config (1100). Props: `text`
  (`QrScanText`: balloon, window title, `notices[]`, prompt, `footnotes[]`, `wrongCode`),
  `onScan(data) → boolean` (true: taken; false: the `wrongCode` error), `onClose?` (the ✕;
  none = the ✕ is drawn but off), `holdBack?` (Android Back on the start look does nothing),
  `initialLook?` (`start` · `note` · `camera` · `error`), `initialError?`, `testIDPrefix`.
  Its camera texts are `strings.qrScan`.

## As built (2026-11-17, Server files)

- **ListBox** (controls): `items`, `keyOf`, `renderRow`, `emptyText`. A `field` Bevel of
  fixed height `sizes.listBoxHeight` (190) around a ScrollView (`nestedScrollEnabled`, so it
  scrolls inside a scrolling screen). `accessibilityRole="list"`, not `accessible`, so each
  row stays its own screen-reader stop. `emptyText` also carries "Loading…" and error lines.
  `selectedId` / `onSelect` from the table above come when something needs selection.
  Rows are `spacing.md` (8) apart inside `spacing.md` padding; `packed` (2026-12-15) drops the
  gap, keeping the padding. **FileList** packs its rows whenever they can be tapped
  (`onPressRow`, both variants): a tappable row is already `sizes.touchTarget` (44) tall, and
  the gap on top made Upload's one-line rows about 52 apart, nearly twice what they were.
- **FileList** (patterns), server variant: `files: FileRow[]` (`{ id, name, size, createdAt,
  status? }`, its own shape: screens map server types to it; `status` is text from
  `strings.ts`), `emptyText`, `now`. Row: name (`trimName`) over a muted caption "size ·
  type · Uploaded when · status" (`strings.format.fileDetail`; type from the name's
  extension via `fileType`; type and status left out when missing). Each row is one accessible stop labelled with the full name and the detail.
  Upload's variant is in As built (2026-11-17, Upload part 1).
- **TextField**: `icon?` (drawn inside the field, before the text) and `labelHidden?` (no
  visible label; `label` is still the accessibility label), for search fields.
- **Icon**: `search` (a magnifier: circle and handle, 24-unit outline).

## As built (2026-11-16, Home)

- **Icon** (controls): `react-native-svg` (in Expo Go; installed with `expo install`).
  `name`: `monitor` · `globe` · `retry` · `gear` (the others in the table come later),
  `size`: `default` (`sizes.icon.default`, 26) · `start` (16, the taskbar button), `tone`
  (any text tone; the SVG draws in `currentColor`). Shapes are the prototype's: outline icons
  in a 24-unit box with `sizes.icon.stroke`, the gear a filled 16-unit pixel shape whose hole
  is `face`. Hidden from screen readers (the button's label says it all).
- **Balloon** (patterns): `title` (bold), optional `label` (caption, muted, bold), `text`
  (label role, **italic**). One SVG behind the text, sized from the text's `onLayout`: a
  black stepped outline and a `tooltip` inside (`steppedOutline(w, h, inset)`, corners
  stepped in by 2px three times, as the prototype's clip-path), and a two-triangle tail at
  `sizes.balloon.tailLeft` that opens the body's bottom edge. Draws nothing until measured.
  `accessible` with `accessibilityRole="text"`, so TalkBack reads it as one text item.
  A layout at the same size keeps the old size object, so it doesn't redraw on every pass.
- **ConfirmWindow** (patterns): `title`, `prompt`, `primary` / `secondary`
  (`{ label, onPress, disabled? }`). All title-bar buttons disabled: it can't be closed;
  the screen decides when it shows. Buttons `minWidth: sizes.dialogButtonWidth`.
- **Button** `start`: the touchable (Pressable) is `alignSelf: 'flex-start'` too, not only
  the face, or its touch area spans the whole taskbar. **Changed 2026-11-28:** the touchable
  and face both `flexGrow: 1`, so the button fills the taskbar's height, navigation area
  included, with the bar's 2 px padding around it; face `minWidth:
  sizes.startButtonMinWidth` (160). The label and gear are centred in the middle of the whole
  button, navigation area included (user's choice after seeing it on the phone). Other
  variants unchanged.
  The Taskbar's height is now **fixed** (`height: sizes.taskbarHeight + inset`, was
  `minHeight`): with an open-ended height, Yoga let the growing start button stretch the bar
  over the whole screen (seen on the phone; Jest doesn't lay out, so the test pins the
  fixed height).
- **Taskbar** (patterns): `onProperties`. A `face` strip, 2px `bevelLight` top edge,
  a fixed `height: sizes.taskbarHeight + inset` (was `minHeight`, see Button `start` above),
  with a `start` Button (gear icon, "Properties"). In
  normal layout at the bottom of the `(taskbar)` layout. **Changed 2026-11-28:** it reaches
  the screen's bottom edge: it grows taller by the bottom inset (`useSafeAreaInsets().bottom`,
  Android's navigation buttons or gesture bar), as `minHeight: sizes.taskbarHeight + inset`
  and `paddingBottom: spacing.xs + inset`, so its grey fills that area and the button stays
  above it; no inset, normal height. (Superseded the same day: the bar's bottom padding is
  back to `spacing.xs`; the start button fills the inset and lifts its content, see Button
  `start` above.) The root layout no longer pads the bottom: it's a plain
  view (`app-root`) padded by the top, left and right insets, and the root Stack pads each
  screen's content by the bottom inset (`contentStyle`), except the `(taskbar)` group's
  (its own `Stack.Screen` options). The inset belongs to each screen, not to a spacer under
  the Stack: a route-dependent spacer appeared the moment Properties was pressed, while
  Home was still showing, and squeezed its taskbar for the length of the transition.
- **Text**: `italic` uses Atkinson Hyperlegible's real italic file (`fonts.messageItalic`),
  message font only; with `bold` too, bold wins (no bold italic is loaded).

## As built (2026-11-15)

- **Button**: `ref` (React 19 ref-as-prop, typed `Ref<ComponentRef<typeof View>>`) on the
  `Pressable`, so Dialog can move screen-reader focus to it.
- **TextField**: controlled: `label`, `value`, `onChangeText`, `placeholder?`, `hint?`,
  `maxLength?`, `filter?`, `editable?` (default true), `testID?`. Every change runs `filter`,
  then cuts to `maxLength`. The native `maxLength` prop is **not** set: it would cut a paste
  before the filter could drop characters. Length counts characters (`Array.from`), not
  UTF-16 units. Input text is `body`; `editable={false}` uses the `disabled` tone; the
  placeholder is `muted`. Hint (`caption`, muted) left and counter right; the counter's
  screen-reader label is `strings.ui.textField.countLabel` ("4 of 20 characters"), and the
  input's `accessibilityHint` is the hint.
- **Dialog**: `kind` (`'error'` only), `heading?` (default `strings.ui.dialog.error`; also the
  title-bar text), `message`, `code?: string | number`, `details?: string`, `primary`,
  `secondary?`, `testID?`. A full-screen absolute overlay (no dimming, no RN `Modal`, which
  would be its own native window above the DEV button) on `layers.dialog` (`theme.ts`, below
  the DEV button's `layers.devButton`, 1000). The window sits in a view with `accessibilityRole="alert"`.
  Focus: `AccessibilityInfo.sendAccessibilityEvent(ref, 'focus')` on the primary button
  (`setAccessibilityFocus` is deprecated). The error icon is drawn with views (an `error`
  red disc, black 1px edge, white ✕), sizes `sizes.dialogIcon` (still views: `Icon` exists, but there's no `iconError` colour in `theme.ts` yet). A 422
  `detail` list must be turned into text by the caller before it goes in `details`.
- **Dialog and screen readers:** the window view has `accessibilityViewIsModal` (iOS only).
  On Android the overlay blocks touches but TalkBack can still reach the screen behind, so
  **a screen showing a Dialog sets `importantForAccessibility="no-hide-descendants"` on its
  own content** while it's open, and handles Android's Back button itself through
  `usePopupBack` (below), never a bare `BackHandler` effect. Exception: where Back already
  does what the Dialog's button does, the screen leaves Back to the stack (Pairing step 2's
  error, whose Back returns to step 1, 1080).

## Notes

- `Icon` is SVG through `react-native-svg` (in Expo Go).
- `Balloon` corners and `ResultPopup` offset have no direct RN equivalent: the Balloon draws
  a stepped SVG outline sized from `onLayout` (As built 2026-11-16), and the ResultPopup's
  offset is a `theme.ts` value (As built 2026-11-14). A 9-slice image was the first idea.

## Plan (one feature per layer, tests first)

1. **Primitives** with `theme.ts` (2020, 2030): Bevel edge colours per kind; Text variants/tones.
2. **Window, TitleBar, Button**: buttons enabled only with handlers; pressing doesn't resize;
   disabled has `accessibilityState` and ignores presses.
3. **Other controls**: TextField filter before limit (paste too), ListBox empty/selection,
   ProgressBar both modes, the rest.
4. **Patterns**: Dialog (1 vs 2 buttons, ✕, focus, code/details rows), ConfirmWindow,
   FileList statuses, then the rest (PropertySheet was dropped; its Unknown/N/A rule is
   tested in `lib/properties.ts`).
5. **Testing menu** behind `SHOW_TESTING_MENU`.

## As built (2026-12-13, Unregister)

- **Dialog** (patterns): `kind="warning"` shows the `warning` Icon (size `dialog`) where the
  error icon goes; its testID is `<testID>-icon-warning`, as `info`'s is `<testID>-icon-info`.
  First used by Properties' Delete registry confirm ([1055](1055-unregister.md)).
  `disabled?` turns off the primary and secondary buttons and the ✕ (no `onClose` passed, so
  the title bar greys it), for a confirm whose request is running.
- **SoonTag** is no longer beside Properties' Delete registry button (the button works); only
  GroupBox `soon` uses it now. The Button `hint` prop (2026-11-28) is removed: no screen used it
  any more.

## As built (2026-12-14, Rename on Server status, part 1)

- **RenameDialog** (patterns, new): chosen over giving `Dialog` a content slot, since a rename
  is a small form (typed text, an OK that is sometimes off, a busy look) and `Dialog` stays a
  message box. Focus goes to the field (`autoFocus`, opening the keyboard), not to OK as in
  `Dialog`. Same screen-reader rule as `Dialog`: the screen hides its own content while it's
  open and handles Android's Back. First used by Server status ([1070](1070-server-files.md)).
- **popupStyles** (`patterns/popupStyles.ts`, new): the overlay, the centred window at
  `sizes.dialogWidth`, and the button row, moved out of `Dialog` so both popups share them.
  `Dialog` looks the same.
- **TextField**: `suffix?` (drawn inside the field after the text) and `autoFocus?`.
- **FileList**, server variant: `onPressRow?(id)` turns each row into a `Pressable` button with
  the same label (full name and detail line) and `rowHint?` as its accessibility hint. Without
  it, rows are plain views as before. A button row is at least `sizes.touchTarget` (44) tall,
  its two lines centred, so it meets the touch-target rule; plain rows keep their height.
- **FileList**, upload variant (2026-12-15, Upload rename, 1090): `onPressRow?(id)` and
  `rowHint?` make a **queued** row's name, size and status one button (its label as before,
  the hint added, at least `sizes.touchTarget` tall); the ✕ stays a separate button, and
  waiting / sending / failed rows stay plain. `RenameDialog` is reused there unchanged.

## As built (2026-12-15, popups own Back only while their screen is in focus)

- **`usePopupBack(open, onBack)`** (`src/lib/usePopupBack.ts`, new): the one way a screen's
  popup takes Android's Back. While `open` is true **and** its screen is focused
  (`useFocusEffect`), a `hardwareBackPress` listener calls `onBack` and returns `true`; blur,
  close and unmount remove it. `onBack` decides what closes (or nothing, e.g. while busy); the
  newest `onBack` is always called. Why: a screen under a Stack stays mounted when another
  opens on top, so the old `useEffect` + `BackHandler` kept taking Back from the screen on top
  (Back on Properties did nothing while Upload or Server status had a popup open). Used by
  Register, Properties, Upload, Server status (`useRenameFile`) and `QrScanStep` (Pairing
  step 1, Server config). While open and focused it also counts the popup in the session
  (`popupOpened` / `popupClosed`, `openPopups`, 1010), which turns the Taskbar off.
- **Server status** closes its rename popup and error Dialog when another screen opens on
  top, as Upload already did. A rename already sent keeps going: its answer still updates the
  list (200) or reloads it (404 / 409), but opens nothing and leaves alone any popup opened
  since (a count in `useRenameFile` that goes up on each blur tells the two apart). Once the
  screen has closed, an answer changes nothing.
- **Taskbar**: `disabled?` turns the Properties button off and hides the bar from screen
  readers (`importantForAccessibility="no-hide-descendants"`, `accessibilityElementsHidden`).
  The `(taskbar)` layout sets it while the session's `openPopups` is above 0
  ([1010](1010-app-state.md)), so a popup can't be left open under Properties.

## As built (2026-12-16, shared text and announcements)

- **Text:** a `ui/` component reads only shared groups of `strings.ts` (`ui`, `format`,
  `connection`, `serverAccess`, and the Taskbar's own `taskbar`), never a screen's.
  `RenameDialog` reads `strings.ui.renameDialog`; `FileList` reads `strings.ui.fileList`, which
  also holds the search, no-match, file-count and row-hint texts Upload and Server status
  share (each defined once). Server status keeps the rename's error lines and notices in
  `strings.serverFiles.rename`. `src/constants/strings.test.ts` scans `components/ui` for this.
- **Announcements** (`accessibilityLiveRegion="polite"`, Android): RenameDialog's error line and
  "Renaming…", ListBox's empty text, the StatusBar (all but its `time`), ResultPopup's
  message, and the waits on the server-config check and Pairing step 2. Home and Register's
  status lines already had one.
- **Dialog focus:** a Dialog takes screen-reader focus on mount only. A screen that swaps one
  Dialog's content (Properties: confirm → error) gives it a `key` per outcome, so the new
  message is a new Dialog and is announced.

## As built (2026-12-16, reuse and structure)

- **SearchField** (patterns, new): the search field above a file list, on Server status (1070)
  and Upload (1090). A `TextField` with the `search` icon, `labelHidden`, label and
  placeholder `strings.ui.fileList.search`. Props: `value`, `onChangeText`, `testID?` (the
  icon gets `${testID}-icon`). Screens no longer build that TextField themselves.
- **StatusBar**'s segment type `StatusSegment` (`{ text, dot? }`) lives in
  `lib/statusSegments.ts`, with `connectionSegment(connection)` and
  `statusSegments(connection, text?)` (the connection, then the count or "Sending x of y…");
  it is no longer exported from `@/components/ui`. Properties' server status
  (`serverStatus`, 1110) is built on `connectionSegment` too.
- **Imports point one way**: `app` → `components` → `lib` → `state` / `constants` (except that
  the session store imports `lib/uploadQueue`'s types). `lib/`
  and `state/` import nothing from `components/`, checked by `src/__tests__/structure.test.ts`.
  So the testing menu's mock data (`mockSentFiles`, `mockUploadQueue`) moved to `src/lib/dev/`;
  `components/dev/` keeps only `DevMenu`, `DevButton` and `devRoutes`.
- Shared moves: `lib/navigation.ts` `goHome()` (`router.dismissTo('/home')`) and
  `goBackOr(path)` (back when there's a screen behind, else replace with `path`), used by
  Server status, Upload, Properties and Pairing steps 1 and 2.

## As built (2026-12-16, accessibility fixes)

- **TitleBar**: the title is one `accessibilityRole="header"` and wraps when it's long (no
  `numberOfLines`); the buttons stay at the top (`alignSelf: 'flex-start'`). A disabled
  _ ▫ ✕ is hidden from screen readers (`accessibilityElementsHidden`,
  `importantForAccessibility="no-hide-descendants"`): it does nothing, so it's no stop. Only an
  enabled button gets the `hitSlop`: the 16px buttons sit 2px apart, so a 15px slop on each
  overlapped its neighbours by 28px, and a disabled _ or ▫ could take a tap meant for ✕.
  Tests reach a disabled title-bar button with `includeHiddenElements: true`.
- **`useHoldBack(active)`** (`src/lib/useHoldBack.ts`, new), beside `usePopupBack`: while
  `active` and its screen is focused, Android's Back does nothing (the listener returns
  `true`). It closes nothing and counts no popup in the session, so the Taskbar stays. Blur,
  off and unmount release it. Used by Server config's checking look (1100).
