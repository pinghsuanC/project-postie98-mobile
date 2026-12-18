// All user-facing text, grouped by screen. Text with values in it is a function.
import type { FileStatus } from './enums';

/** The tag on a feature that isn't built yet (SoonTag, GroupBox `soon`). */
const SOON = 'Soon to come';

/** Text shared by every screen that scans a QR code on the PC (1080, 1100). */
const qrScan = {
  openCamera: 'Open camera',
  /** The note before Android's camera permission prompt. */
  cameraNoteTitle: 'Camera',
  cameraNoteHeading: 'Camera access',
  cameraNote: 'Postie98 uses the camera only to read the QR code on your PC. Android will ask for permission next.',
  continue: 'Continue',
  notNow: 'Not now',
  /** The camera window. */
  scanTitle: 'Scan QR code',
  pointCamera: 'Point the camera at the QR code on your PC.',
  looking: 'Looking for a QR code…',
  cancel: 'Cancel',
  scanError: "Couldn't scan the QR code. Make sure camera access is allowed, then try again.",
  /** Android won't ask for the camera again: only the system settings can turn it on. */
  cameraBlocked: 'Camera access is turned off for Postie98. Turn it on in Settings, then try again.',
  openSettings: 'Open settings',
  ok: 'OK',
} as const;

export const strings = {
  /** Text inside the shared UI components (src/components/ui/). */
  ui: {
    terminalTitle: 'POSTIE98.EXE',
    terminalCursor: '_',
    /** Title-bar buttons' accessibility labels (the pictograms are drawn, not text). */
    titleBar: {
      minimize: 'Minimize',
      maximize: 'Maximize',
      close: 'Close',
    },
    textField: {
      /** The counter under a field with a length limit. */
      count: (length: number, max: number) => `${length}/${max}`,
      /** What screen readers say for the counter. */
      countLabel: (length: number, max: number) => `${length} of ${max} characters`,
    },
    /** A PropertyRow as screen readers hear it: "Name, friend". */
    propertyRow: {
      label: (label: string, value: string) => `${label}, ${value}`,
    },
    /** The tag on a feature that isn't built yet (SoonTag, GroupBox `soon`). */
    soon: SOON,
    /** GroupBox's label with its "Soon to come" tag, read as one header. */
    soonLabel: (label: string) => `${label}, ${SOON}`,
    /** What a screen reader says for the StatusBar's announced segments: "Connected, 3 files". */
    statusBarLabel: (texts: string[]) => texts.join(', '),
    dialog: {
      /** Default heading of an error dialog. */
      error: 'Error',
      code: 'Code',
      details: 'Details',
    },
    /** The rename popup (RenameDialog, 2010), on Server status and in the Upload queue. */
    renameDialog: {
      title: 'Rename file',
      label: 'File name',
      ok: 'OK',
      cancel: 'Cancel',
      busy: 'Renaming…',
      /** What screen readers say for the extension after the field. */
      extensionLabel: (extension: string) => `Extension ${extension}, kept`,
    },
    /** File lists (FileList, 2010) and the search and count around them, on Upload and Server status. */
    fileList: {
      search: 'Search files',
      noMatch: (query: string) => `No files match "${query}"`,
      /** A status bar segment: how many files the list holds. */
      fileCount: (n: number) => (n === 1 ? '1 file' : `${n} files`),
      /** What screen readers add to a row: a tap opens the rename popup. */
      rowHint: 'Opens rename',
      /** A queued row's ✕, for screen readers. */
      remove: (name: string) => `Remove ${name}`,
      waiting: 'Waiting',
      failed: 'Failed',
      percent: (n: number) => `${n}%`,
      /** What a screen reader says for a queued row: name, size, then its status when it has one. */
      rowLabel: (name: string, size: string, status?: string) => [name, size, status].filter(Boolean).join(', '),
    },
  },
  /**
   * Cloudflare Access turned the phone away after start-up (1100): every flow shows this one
   * message. The next launch's /health sends the phone to Server config to scan again.
   */
  serverAccess: {
    refused: 'Your server turned this phone away. Close and reopen the app to scan its code again.',
  },
  landing: {
    connecting: 'Trying to connect ...',
    notRegisteredTitle: 'Not registered',
    notRegistered: 'You are not welcomed yet. Redirecting you to register...',
    welcomeTitle: 'Welcome back',
    welcome: (userName: string) => `Welcome back ${userName}, redirecting..`,
    welcomeNoName: 'Welcome back, redirecting..',
    signInFailedTitle: "Can't sign in",
    signInFailed: 'If you keep having issues, please contact the database owner.',
    unreachableTitle: 'Server unreachable',
    unreachable: "Can't reach your server. Make sure it's running, then retry.",
    retry: 'Retry',
  },
  register: {
    title: 'Welcome to Postie98',
    intro:
      "This phone isn't registered yet. Tell us your name, and give this phone a name so your desktop can recognize it.",
    userNameLabel: 'Your name',
    userNamePlaceholder: 'e.g. Alex',
    userNameHint: 'What the app calls you.',
    deviceNameLabel: 'Device name',
    deviceNameDefault: 'My Android phone',
    deviceNameHint: 'Letters, numbers, spaces, - and _ only.',
    submit: 'Register this phone',
    userNameRequired: 'Please enter your name.',
    deviceNameRequired: 'Please enter a device name.',
    creatingKeys: 'Creating keys…',
    registering: 'Registering…',
    registered: 'Registered!',
    unreachable:
      "Couldn't reach your server, so this phone wasn't registered. Make sure the server is running, then try again.",
    serverError: "The server couldn't register this phone.",
    ok: 'OK',
  },
  home: {
    /** The balloon's first line, by part of day; `name` is the user name or `friend`. */
    greeting: {
      morning: (name: string) => `Good morning, ${name}`,
      afternoon: (name: string) => `Good afternoon, ${name}`,
      evening: (name: string) => `Good evening, ${name}`,
    },
    /** Used in the greeting when no user name is stored. */
    friend: 'friend',
    quoteLabel: 'QUOTE OF THE DAY',
    titleUnpaired: 'Not connected to a PC',
    titlePaired: 'Connected to your server',
    titleServerError: "Can't reach your server",
    /** Cloudflare Access turned the phone away (1100); its status line is serverAccess.refused. */
    titleRefused: 'Your server refused this phone',
    connect: 'I want to connect to my PC',
    viewServerFiles: 'View server files',
    retry: 'Retry',
    /** The big button and the status line while Home checks its connection. */
    checking: 'Checking…',
    serverConnected: 'Server connected',
    serverError: 'Server error, please check your server and retry.',
    uploadTitle: 'Upload',
    uploadPrompt: 'Do you want to upload?',
    yes: 'Yes',
    no: 'No',
  },
  taskbar: {
    properties: 'Properties',
  },
  /**
   * Pairing step 1 and the server config, both scanning a QR code on the PC (1080, 1100).
   * The camera note, window and errors are the same on both (components/pairing/QrScanStep).
   */
  qrScan,
  pairing: {
    balloonTitle: "Let's pair!",
    balloonText: 'Please run the program on your computer. A QR code should appear for this phone.',
    stepOneTitle: 'Pair with your PC — Step 1 of 2',
    noShare: "Don't share the QR code with anyone.",
    validFor: 'The QR code is only valid for 3 minutes.',
    scanPrompt: 'Scan the QR code on your PC',
    fingerprintNote:
      'The connection is done between device fingerprints, a factory reset of your phone will need a re-pairing.',
    onePcNote: 'Currently you can only connect with 1 PC.',
    /** A QR code was read, but it isn't the one the PC shows for pairing. */
    notPairingQr: "That isn't a Postie98 pairing code. Scan the QR code on your PC.",
    /** Step 2: claiming the code on the server. */
    stepTwoBalloonTitle: 'Almost there…',
    stepTwoBalloonText: 'Your PC is checking the code. This only takes a moment.',
    stepTwoTitle: 'Pair with your PC — Step 2 of 2',
    waiting: 'Waiting for the server to respond…',
    claimError: 'Something went wrong on the server. Please scan the QR code again.',
    back: 'Back',
  },
  /** The server config (1100): scanning the PC's server-config QR code before Landing. */
  serverConfig: {
    balloonTitle: "Let's connect!",
    balloonText: 'Please run the program on your computer and open its server code. A QR code should appear for this phone.',
    windowTitle: 'Connect to the server',
    noShare: "Don't share the QR code with anyone.",
    scanPrompt: 'Scan the code on the desktop if you want to join the server.',
    onceNote: 'You only need to do this once, or when the server gets new access keys.',
    /** A QR code was read, but it isn't the PC's server-config code. */
    notServerConfigQr: "That isn't a Postie98 server code. Scan the server code on your PC.",
    /** After a scan, while GET /health runs with the scanned values. */
    checking: 'Checking the server…',
    /** Cloudflare turned the scanned values away. */
    refused: "Those values didn't get through. Scan the QR code on your PC again.",
    /** No answer, or the server is up but its database isn't. */
    unreachable: "Couldn't reach the server. Make sure it's running, then scan the QR code again.",
    /** The server answered, but secure storage couldn't keep the values. */
    saveFailed: "Couldn't save the values on this phone. Please scan the QR code again.",
  },
  /** The connection segment of a status bar (Upload, Server status, Properties; lib/statusSegments.ts). */
  connection: {
    checking: 'Checking…',
    connected: 'Connected',
    notConnected: 'Not connected',
    serverError: "Can't reach server",
    /** Cloudflare Access turned the phone away (1100). */
    refused: 'Server refused',
  },
  serverFiles: {
    title: 'Server status',
    empty: 'No files on server',
    loading: 'Loading…',
    loadError: "Can't reach your server",
    retry: 'Retry',
    back: 'Back',
    /** Renaming on the server: the popup's error lines and the notices after it (1070). */
    rename: {
      /** The notice Dialog's button. */
      ok: 'OK',
      /** The server refused the name (400); shown under the field. */
      badName: "Use only letters, digits, spaces, '-' and '_'.",
      /** No answer from the server (or a 5xx); shown under the field, OK tries again. */
      unreachable: "Can't reach your server. Try again.",
      /**
       * Any other refusal (401, 403, 422); shown under the field. Cloudflare's refusal shows
       * serverAccess.refused instead.
       */
      rejected: (status: number) => `The server refused the rename (${status}).`,
      /** 404: the error Dialog after the popup closes. */
      gone: 'This file is no longer on the server.',
      /** 409: the error Dialog after the popup closes. */
      locked: "Your PC already downloaded this file, so it can't be renamed.",
    },
  },
  /** File sizes and times in file lists (lib/format.ts). */
  format: {
    size: { B: (n: string) => `${n} B`, KB: (n: string) => `${n} KB`, MB: (n: string) => `${n} MB`, GB: (n: string) => `${n} GB` },
    today: (time: string) => `Today ${time}`,
    yesterday: 'Yesterday',
    /**
     * A file row's second line: "2.3 MB · JPG · Uploaded Today 4:12 PM · Pending". `when` is the
     * upload time (formatWhen); `type` and `status` are left out when missing.
     */
    fileDetail: ({ size, type, when, status }: { size: string; type?: string; when: string; status?: string }) =>
      [size, type, `Uploaded ${when}`, status].filter(Boolean).join(' · '),
    /** What a screen reader says for a file row: the full name, then its second line. */
    rowLabel: (name: string, detail: string) => `${name}, ${detail}`,
    /** A file's server status (constants/enums.ts FileStatus), as shown in file lists. */
    fileStatus: {
      pending: 'Pending',
      uploaded: 'Uploaded',
      downloaded: 'Downloaded',
      deleted: 'Deleted',
    } satisfies Record<FileStatus, string>,
  },
  upload: {
    title: 'Pending upload',
    empty: 'Your upload queue is empty',
    clearAll: 'Clear all',
    add: 'Add…',
    upload: 'Upload',
    sending: 'Sending…',
    /** Takes Upload's place while the queue has failed files (it sends only those). */
    retryFailed: 'Retry failed',
    /** Status bar segments (the connection's are in `connection`). */
    sendingCount: (current: number, total: number) => `Sending ${current} of ${total}`,
    /** Before the first file goes: checksums and the server's go-ahead. */
    preparing: 'Preparing…',
    /** Picking files. */
    tooLargeOne: (name: string, size: string, max: string) => `${name} is too large (${size}). Files can be up to ${max}.`,
    tooLargeMany: (count: number, max: string) => `${count} files are too large. Files can be up to ${max}.`,
    unknownSizeOne: (name: string) => `Couldn't read the size of ${name}.`,
    unknownSizeMany: (count: number) => `Couldn't read the size of ${count} files.`,
    pickError: "Couldn't open your files. Please try again.",
    /** Result popups. */
    popupTitle: 'Upload',
    complete: 'Upload complete',
    sent: (n: number) => (n === 1 ? '1 file sent to your PC.' : `${n} files sent to your PC.`),
    partial: (sent: number, total: number) => `${sent} of ${total} sent. Please retry.`,
    ok: 'OK',
    /** The Back window. */
    backTitle: 'Back',
    backPrompt: 'Back to home screen?',
    backNote:
      'Only In-progress items will be preserved. Failed items will be automatically removed once leaving this screen. Please check the files uploaded on the server page.',
    backYes: 'Yes',
    backNo: 'No',
  },
  share: {
    title: 'Send to your PC',
  },
  properties: {
    title: 'Properties',
    /** What stands for the hidden middle of the device ID: `3f9a7***c5a`. */
    idMask: '***',
    /** A value that exists but isn't known (the missing-values rule, 1110). */
    unknown: 'Unknown',
    /** A value that doesn't exist, e.g. no paired PC. */
    notApplicable: 'N/A',
    groups: {
      you: 'You',
      phone: 'This phone',
      pc: 'Paired PC',
      server: 'Server',
      storage: 'Storage',
      about: 'About',
    },
    rows: {
      name: 'Name',
      deviceId: 'Device ID',
      address: 'Address',
      status: 'Status',
      app: 'App',
      version: 'Version',
    },
    /** The Storage group until storage is counted: no number used yet. */
    storageUsed: (limitGb: number) => `– of ${limitGb} GB used`,
    unpair: 'Unpair',
    deleteRegistry: 'Delete registry from server',
    back: 'Back',
    /** Delete registry from server (context/details/1055): the confirm and its errors. */
    unregister: {
      heading: 'Delete registry',
      confirm:
        "Delete this phone from the server? It forgets this phone, its key and the server code, and you'll need to scan the server code again.",
      yes: 'Yes',
      no: 'No',
      ok: 'OK',
      filesWaiting: "This phone still has files the PC hasn't downloaded yet. Please try again later.",
      unreachable: "Couldn't reach the server. Please try again later.",
      failed: "The server couldn't delete this phone.",
    },
  },
  /** Testing menu (local and dev builds only, context/details/1020). */
  dev: {
    banner: 'DEV ONLY',
    footer: 'Tap the yellow DEV button on any screen to come back here.',
    button: 'DEV',
    buttonLabel: 'Open testing menu',
    /** Shown on a placeholder screen opened in a test state from the menu. */
    stateLine: (state: string) => `Test state: ${state}`,
    /** Register's server-error test state shows these in the dialog's code box. */
    registerSampleCode: 'XXX',
    registerSampleDetails: '<detail from the server goes here>',
    sections: {
      serverConfig: 'Server config',
      landing: 'Landing',
      register: 'Register',
      home: 'Home',
      pairing: 'Pairing',
      server: 'Server',
      upload: 'Upload',
      sharing: 'Sharing',
      device: 'Device & User',
    },
    entries: {
      serverConfig: 'Server config - scan',
      serverConfigCameraNote: 'Server config - camera note',
      serverConfigCamera: 'Server config - camera',
      serverConfigChecking: 'Server config - checking',
      serverConfigError: 'Server config - error',
      landing: 'Landing',
      register: 'Register',
      registerUnreachable: 'Error - server unreachable',
      registerServerError: 'Error - server error',
      homeUnpaired: 'Unpaired',
      homePaired: 'Paired',
      homeChecking: 'Paired - checking',
      homeServerError: 'Paired - server error',
      pairingScan: 'Step 1 - scan',
      pairingWait: 'Step 2 - wait',
      pairingCameraNote: 'Step 1 - camera note',
      pairingCamera: 'Step 1 - camera',
      pairingScanError: 'Step 1 - error',
      pairingWaitError: 'Step 2 - error',
      serverEmpty: 'Server status - empty',
      serverFiles: 'Server status - files',
      serverRenameOpen: 'Server status - rename',
      serverRenameBusy: 'Server status - renaming',
      serverRenameError: 'Server status - rename error',
      uploadStart: 'Upload - start',
      uploadInProgress: 'Upload - in progress',
      uploadPartialFailed: 'Upload - partial failed',
      uploadTooLarge: 'Upload - file too large',
      uploadSuccess: 'Upload - success',
      uploadRenameOpen: 'Upload - rename',
      shareReady: 'Shared file to PC',
      shareLoading: 'Shared file - loading',
      shareError: 'Shared file - error',
      properties: 'Properties',
      propertiesNotPaired: 'Properties - not paired',
    },
  },
} as const;
