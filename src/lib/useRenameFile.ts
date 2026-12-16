// The Server status rename (context/details/1070, Rename): the RenameDialog's state, the
// request (lib/renameFile.ts) and the error Dialog after a 404 / 409, kept out of the screen.
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { SentFile } from '@/api/types';
import { mockSentFiles } from '@/components/dev/mockSentFiles';
import { ServerFilesState } from '@/constants/screenStates';
import { strings } from '@/constants/strings';
import { renameServerFile, type RenameOutcome } from '@/lib/renameFile';
import { usePopupBack } from '@/lib/usePopupBack';

const r = strings.serverFiles.rename;

/** The open rename popup: which file, and whether the server is renaming it or refused the name. */
type Rename = { fileId: string; fileName: string; busy: boolean; error?: string };

/** After a 404 / 409 the popup closes and an error Dialog says why. */
type Notice = Extract<RenameOutcome['kind'], 'gone' | 'locked'>;

/** The popup's error line for an answer that leaves it open (OK can try again). */
function errorLine(outcome: Exclude<RenameOutcome, { kind: 'done' | Notice }>): string {
  switch (outcome.kind) {
    case 'badName':
      return r.badName;
    case 'unreachable':
      return r.unreachable;
    case 'refused':
      return strings.serverAccess.refused;
    case 'rejected':
      return r.rejected(outcome.status);
  }
}

const RENAME_STATES: (ServerFilesState | undefined)[] = [
  ServerFilesState.RENAME_OPEN,
  ServerFilesState.RENAME_BUSY,
  ServerFilesState.RENAME_ERROR,
];

/** A testing-menu rename look: the popup on the mock list's first file. */
function testRename(state: ServerFilesState | undefined, now: Date): Rename | null {
  if (!RENAME_STATES.includes(state)) return null;
  const [first] = mockSentFiles(now);
  return {
    fileId: first.file_id,
    fileName: first.file_name,
    busy: state === ServerFilesState.RENAME_BUSY,
    error: state === ServerFilesState.RENAME_ERROR ? r.badName : undefined,
  };
}

/**
 * The rename popup and its error Dialog (1070, Rename). OK sends the new name and keeps the
 * popup busy until the server answers: 200 → `onRenamed` and close; 404 / 409 → close, the
 * Dialog, and `reload`; anything else → the popup's error line, OK tries again. While either
 * is open, Android's Back closes it (the Dialog first), never while busy. Leaving the screen
 * (another one opened on top) closes both; an answer to a rename sent before that still
 * updates the list but touches no popup, not even one opened since. Once the screen has
 * closed, an answer changes nothing. In a testing-menu state the list is a mock, so OK only
 * closes the popup.
 */
export function useRenameFile({
  testState,
  now,
  files,
  reload,
  onRenamed,
}: {
  testState: ServerFilesState | undefined;
  now: Date;
  files: SentFile[];
  reload: () => Promise<void>;
  onRenamed: (fileId: string, fileName: string) => void;
}) {
  const [rename, setRename] = useState<Rename | null>(() => testRename(testState, now));
  const [notice, setNotice] = useState<Notice | null>(null);
  // False once the screen has closed: answers after that change nothing.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // Goes up each time the screen loses focus: an answer to a rename sent before then belongs to
  // a popup that is gone, so it updates the list but touches no popup (a newer one may be open).
  const visit = useRef(0);
  useFocusEffect(
    useCallback(
      () => () => {
        visit.current += 1;
        // The screen stays mounted under the one on top: coming back must not show these again.
        setRename(null);
        setNotice(null);
      },
      [],
    ),
  );
  const sending = useRef(false);

  const openRename = (fileId: string) => {
    const file = files.find((f) => f.file_id === fileId);
    if (file) setRename({ fileId, fileName: file.file_name, busy: false });
  };
  // Cancel, ✕ and Android's Back close the popup, except while the server is renaming.
  const closeRename = useCallback(() => setRename((open) => (open?.busy ? open : null)), []);
  const closeNotice = useCallback(() => setNotice(null), []);

  usePopupBack(!!rename || !!notice, () => {
    if (notice) closeNotice();
    else closeRename();
  });

  const submitRename = useCallback(
    async (stem: string) => {
      if (!rename || sending.current) return;
      if (testState) {
        setRename(null);
        return;
      }
      const { fileId } = rename;
      const sentOn = visit.current;
      sending.current = true;
      setRename({ ...rename, busy: true, error: undefined });
      const outcome = await renameServerFile(fileId, stem);
      sending.current = false;
      if (!mounted.current) return;
      // Left the screen meanwhile: the popup was closed then; only the list catches up.
      const here = visit.current === sentOn;
      switch (outcome.kind) {
        case 'done':
          if (here) setRename(null);
          onRenamed(fileId, outcome.fileName);
          return;
        case 'gone':
        case 'locked':
          // The list is out of date: say why, and load it again behind the Dialog.
          if (here) {
            setRename(null);
            setNotice(outcome.kind);
          }
          void reload();
          return;
        default:
          if (here) setRename({ ...rename, busy: false, error: errorLine(outcome) });
      }
    },
    [rename, testState, onRenamed, reload],
  );

  return { rename, notice, openRename, closeRename, closeNotice, submitRename };
}
