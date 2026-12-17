// Upload's popups (context/details/1090): a pick problem (or a testing-menu look's popup), the
// send's outcome from the session store, and the rename popup on a queued file. Android's Back
// closes the one open (usePopupBack), and leaving Upload closes the rename popup: the taskbar
// opens Properties over Upload, which stays mounted, so coming back would show it again.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { outcomePopup, renameQueued, type QueuedFile, type UploadPopup } from '@/lib/uploadQueue';
import { usePopupBack } from '@/lib/usePopupBack';
import { getSession, useSession } from '@/state/session';

/** The open rename popup: which queued file. */
type Rename = { fileId: string; fileName: string };

/** The popups a testing-menu look opens with (the look's own type is in lib/dev). */
type FirstPopups = { popup: UploadPopup | null; rename?: Rename };

type Options = {
  /** A testing-menu look: its popup and rename popup open first, and the store's outcome is ignored. */
  look: FirstPopups | null;
  queue: QueuedFile[];
  setQueue: (update: (queue: QueuedFile[]) => QueuedFile[]) => void;
};

export function useUploadPopups({ look, queue, setQueue }: Options) {
  const outcome = useSession((s) => s.uploadOutcome);
  // A pick problem or a look's popup first; otherwise how the last send ended.
  const [pickPopup, setPickPopup] = useState<UploadPopup | null>(look?.popup ?? null);
  const popup = pickPopup ?? (outcome && !look ? outcomePopup(outcome) : null);
  const [rename, setRename] = useState<Rename | null>(look?.rename ?? null);

  useFocusEffect(useCallback(() => () => setRename(null), []));

  const closePopup = useCallback(() => {
    // No pick popup open: the one showing is the send's outcome.
    if (pickPopup) setPickPopup(null);
    else getSession().setUploadOutcome(null);
  }, [pickPopup]);

  const closeRename = useCallback(() => setRename(null), []);

  // The rename popup, else the Dialog. (They're never open together: a send can't start or
  // end while renaming.)
  usePopupBack(!!popup || !!rename, () => {
    if (rename) setRename(null);
    else closePopup();
  });

  /** Opens the rename popup on a queued file (Upload passes it only when renaming is allowed). */
  const openRename = (fileId: string) => {
    const file = queue.find((f) => f.id === fileId);
    if (file) setRename({ fileId, fileName: file.name });
  };

  /** OK: the new name goes into the queue (store, or a look's mock queue); nothing is sent. */
  const submitRename = (stem: string) => {
    if (!rename) return;
    setQueue((q) => renameQueued(q, rename.fileId, stem));
    setRename(null);
  };

  return { popup, showPickPopup: setPickPopup, closePopup, rename, openRename, closeRename, submitRename };
}
