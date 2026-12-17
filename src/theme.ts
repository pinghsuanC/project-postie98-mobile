// The only place colours, fonts, sizes and spacing are defined. Components and screens use
// these tokens by name, never raw values (CLAUDE.md "UI style", records 2020 and 2030).

/** 2030: one fixed light palette. */
export const colors = {
  // Surfaces
  desktop: '#008080',
  face: '#c0c0c0',
  field: '#ffffff',
  tooltip: '#ffffe1',
  terminal: '#000000',
  // Bevels and title bars
  bevelLight: '#ffffff',
  bevelShadow: '#808080',
  bevelDark: '#000000',
  titleBar: '#000080',
  titleText: '#ffffff',
  // Text tones
  text: '#000000',
  muted: '#444444',
  // Darkened from #008000 so it reads on the grey face (~5.4:1); 2030.
  success: '#005000',
  error: '#a00000',
  disabled: '#808080',
  disabledShadow: '#ffffff',
  terminalText: '#c0c0c0',
  // Icons with their own colours (2030 Icons): they keep them whatever the text tone.
  iconWarning: '#ffff00',
  iconInfo: '#000080',
} as const;

/** Testing menu only (src/components/dev/). */
export const devColors = {
  devBanner: '#800000',
  devButton: '#ffff00',
} as const;

/**
 * Font family names, as registered by useFonts in the root layout (the keys of `fontFiles`
 * in components/ui/fonts.ts).
 * Roles point at these, never at a font file directly.
 */
export const fonts = {
  chrome: 'Silkscreen_400Regular',
  message: 'AtkinsonHyperlegible_400Regular',
  messageBold: 'AtkinsonHyperlegible_700Bold',
  messageItalic: 'AtkinsonHyperlegible_400Regular_Italic',
  mono: 'CourierPrime_400Regular',
  terminal: 'VT323_400Regular',
} as const;

const role = (fontSize: number, fontFamily: string, letterSpacingEm = 0) => ({
  fontSize,
  fontFamily,
  letterSpacing: letterSpacingEm * fontSize,
});

/** Silkscreen is tightened by 0.08em (2020). */
const CHROME_SPACING_EM = -0.08;

/** 2020: text roles. */
export const type = {
  title: role(13, fonts.chrome, CHROME_SPACING_EM),
  action: role(13, fonts.chrome, CHROME_SPACING_EM),
  actionLarge: role(15, fonts.chrome, CHROME_SPACING_EM),
  body: role(13, fonts.message),
  label: role(12, fonts.message),
  caption: role(11, fonts.message),
  mono: role(12, fonts.mono),
  terminal: role(20, fonts.terminal),
} as const;

export type TextVariant = keyof typeof type;

/** 2020: text tones. `inverse` is text on the title bar; `terminal` is terminal text. */
export const tones = {
  normal: colors.text,
  muted: colors.muted,
  success: colors.success,
  error: colors.error,
  disabled: colors.disabled,
  inverse: colors.titleText,
  terminal: colors.terminalText,
} as const;

export type TextTone = keyof typeof tones;

/** The engraved look of disabled text: a 1px white shadow down and right. */
export const disabledTextShadow = {
  textShadowColor: colors.disabledShadow,
  textShadowOffset: { width: 1, height: 1 },
  // Android draws no shadow at radius 0, so use the smallest visible blur.
  textShadowRadius: 0.01,
} as const;

/** Text may grow with the system font size, up to this factor: 200% (2020). */
export const maxFontSizeMultiplier = 2;

export const spacing = {
  xxs: 1,
  xs: 2,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
} as const;


/** Bevels are two 1px lines: outer and inner (2000). */
export const borders = {
  line: 1,
} as const;

export const sizes = {
  /** Minimum touch target. */
  touchTarget: 44,
  titleBarHeight: 18,
  titleButtonWidth: 16,
  titleButtonHeight: 14,
  /** The drawn _ ▫ ✕ pictograms on title-bar buttons. */
  titleGlyph: { width: 8, height: 7, stroke: 2, thin: 1, minimizeWidth: 6, crossLength: 9 },
  /** Large button icon above its label. */
  buttonIconGap: 4,
  gif: {
    small: { height: 76 },
    large: { height: 150 },
    half: { height: 76 },
    popup: { width: 180, height: 88 },
  },
  terminalHeight: 400,
  popupWidth: 340,
  /** Dialog (2010): its width, the code/details label column and the drawn error icon. */
  dialogWidth: 300,
  dialogLabelWidth: 56,
  dialogButtonWidth: 88,
  dialogIcon: { size: 32, border: 1, stroke: 3, crossLength: 16 },
  /** A status line under a button (Register, Home): its height stays when it's empty, so nothing jumps. */
  statusLineHeight: 18,
  /** Icon (2010): drawn size; `start` is the taskbar button's. Stroke in viewBox units. */
  icon: { default: 26, start: 16, dialog: 32, stroke: 1.4 },
  /**
   * Balloon (2010): 2px outline, corners stepped in by `step` three times, a tail at `tailLeft`
   * from the left. `tail` is the black triangle's side, `tailInset` how much smaller the yellow
   * one inside it is.
   */
  balloon: { outline: 2, step: 2, steps: 3, tailLeft: 28, tail: 18, tailInset: 4 },
  /** Home (1060): how far the main window's big button sits in from each side. */
  homeActionInset: 12,
  /**
   * QR scan (Pairing step 1 and Server config, 1080, 1100): the Open camera button's width, as in
   * the prototype. A large button with an icon left to size itself stretched down the screen on
   * Android (2026-11-19).
   */
  pairingCameraButton: 170,
  /** ListBox (2010): the list's height; longer lists scroll inside it. */
  listBoxHeight: 190,
  /** Taskbar (2010): the strip's height. */
  taskbarHeight: 44,
  /** Button `start` (2010): its least width; it also fills the taskbar's height. */
  startButtonMinWidth: 160,
  /**
   * ProgressBar (2010): `blocks` slots across the bar, `run` filled ones moving while it's
   * indeterminate, and the bar's height per size.
   */
  progressBar: { blocks: 20, run: 5, gap: 2, height: { default: 22, mini: 12 } },
  /** PropertyRow (2010): the fixed label column, so values line up across groups. */
  propertyLabelWidth: 72,
  /** StatusBar and PropertyRow (2010): the "connected" dot's diameter. */
  statusDot: 7,
  /** How far a Button's content moves while pressed (2010): the bevel sinks, nothing resizes. */
  pressShift: 1,
  /**
   * FileList upload rows (2010): the percent's minimum width, so the size beside it doesn't
   * move as the number grows. Fits "100%" in body text up to 1.5× font scale; past that (the
   * cap is 2×, 2020) the box grows with the text instead of wrapping it.
   */
  uploadRowPercent: 48,
  /** QR scan camera (1080, 1100): the corner brackets' arm length, stroke and inset from the edge. */
  qrBracket: { length: 28, stroke: 4, inset: '18%' },
  /** Testing menu (src/components/dev/): menu button height, so a row's two buttons match. */
  devMenuButtonHeight: 64,
} as const;

/** Stacking order (zIndex, and elevation on Android), lowest first; the DEV button is on top. */
export const layers = {
  dialog: 100,
  /** The DEV button (dev builds), above every screen and popup. */
  devButton: 1000,
} as const;

/** Timings of moving things. */
export const motion = {
  /** Blink period of the terminal cursor. */
  cursorBlinkMs: 500,
  /** An indeterminate ProgressBar moves one block this often. */
  progressStepMs: 150,
} as const;

/**
 * Landing result popups: how far each hangs off the right edge (`offsetRight`) and how far
 * it sits from the screen's vertical centre (`shiftY`), from the prototypes.
 */
export const landingPopups = {
  welcome: { offsetRight: 101, shiftY: -122 },
  notWelcome: { offsetRight: 16, shiftY: 57 },
  offline: { offsetRight: 52, shiftY: -60 },
} as const;
