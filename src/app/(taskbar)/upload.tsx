// Upload, "Pending upload" (context/details/1090): a queue of picked files, with search, ✕
// and Clear all, files over MAX_UPLOAD_BYTES turned away when picked, a status bar with the
// connection (Home's check), and the Back window. Laid out like Server status (1070).
// The queue, the running send and its outcome live in the session store, and `sendQueue()`
// runs outside React, so a send carries on when the user leaves. Files a send didn't get through
// stay Failed, with Retry failed in Upload's place, until the user leaves the screen. A
// testing-menu look works on its own mock queue and never touches the store. A tap on a queued
// file opens the rename popup (RenameDialog, as on Server status); OK renames it in the queue,
// with no request (1090, Rename). The popups' state and Back live in lib/useUploadPopups.ts.
import { getDocumentAsync } from 'expo-document-picker';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { mockUploadLook } from '@/lib/dev/mockUploadQueue';
import {
  Button,
  ConfirmWindow,
  Dialog,
  FileList,
  Gif,
  Icon,
  ProgressBar,
  RenameDialog,
  SearchField,
  StatusBar,
  Window,
} from '@/components/ui';
import { UploadState } from '@/constants/screenStates';
import { strings } from '@/constants/strings';
import { formatTime } from '@/lib/format';
import { useScreenState } from '@/lib/screenState';
import { sendQueue } from '@/lib/sendQueue';
import { goHome } from '@/lib/navigation';
import { statusSegments } from '@/lib/statusSegments';
import { addPicked, dropFailed, filterQueue, pickProblem, removeFile, type QueuedFile } from '@/lib/uploadQueue';
import { useConnection } from '@/lib/useConnection';
import { useNow } from '@/lib/useNow';
import { useUploadPopups } from '@/lib/useUploadPopups';
import { getSession, useSession, type UploadSending } from '@/state/session';
import { spacing } from '@/theme';

const u = strings.upload;
const f = strings.ui.fileList;

export default function Upload() {
  const testState = useScreenState(UploadState);
  // A testing-menu state sets the first look (mock queue, sending, popup); it works from there.
  const [first] = useState(() => (testState ? mockUploadLook(testState) : null));
  const [mockQueue, setMockQueue] = useState<QueuedFile[]>(first?.queue ?? []);
  const storeQueue = useSession((s) => s.uploadQueue);
  const storeSending = useSession((s) => s.uploadSending);
  const queue = first ? mockQueue : storeQueue;
  const setQueue = first ? setMockQueue : getSession().setUploadQueue;
  const sending = first ? first.sending : storeSending;
  const { popup, showPickPopup, closePopup, rename, openRename, closeRename, submitRename } = useUploadPopups({
    look: first,
    queue,
    setQueue,
  });
  // Home's check once when the screen opens, "Checking…" held a moment; a look skips it.
  const { connection } = useConnection(!!first);
  const [query, setQuery] = useState('');
  const now = useNow();

  // Leaving the screen (Yes, ✕, the taskbar, Android Back) drops failed files; a running
  // send's waiting and sending files stay (the Back note). A look never touches the store.
  useFocusEffect(
    useCallback(() => {
      if (first) return;
      return () => {
        const session = getSession();
        session.setUploadQueue(dropFailed);
        // "Please retry" would come back over files that are gone; "all sent" is still true.
        if (session.uploadOutcome?.kind === 'partial') session.setUploadOutcome(null);
      };
    }, [first]),
  );

  const add = async () => {
    try {
      // The picker's own content:// links, not cache copies: in Expo Go, expo-file-system can't
      // read the picker's cache copy ("Missing 'READ' permission"), but it reads these (1090).
      const result = await getDocumentAsync({ multiple: true, copyToCacheDirectory: false });
      if (result.canceled) return;
      const added = addPicked(queue, result.assets);
      setQueue(added.queue);
      showPickPopup(pickProblem(added));
    } catch {
      showPickPopup({ kind: 'error', message: u.pickError });
    }
  };

  const connected = !first && connection === 'paired';
  const canUpload = connected && !sending && queue.some((file) => file.status === 'queued');
  // Files a send didn't get through: Retry failed is the only action (the prototype's partial mode).
  const hasFailed = !sending && queue.some((file) => file.status === 'failed');

  const rows = filterQueue(queue, query);
  const emptyText = queue.length === 0 ? u.empty : f.noMatch(query.trim());
  const status = statusSegments(connection, sendingText(sending) ?? f.fileCount(queue.length));

  return (
    <View style={styles.screen}>
      <ScrollView
        testID="upload-content"
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        // While a popup is open, TalkBack must stay in it (Dialog notes, 2010).
        importantForAccessibility={popup || rename ? 'no-hide-descendants' : 'auto'}
      >
        <Gif slot="banner" size="large" testID="upload-gif" />
        <Window title={u.title} onClose={goHome}>
          {sending ? (
            <Gif slot="sending" size="small" testID="upload-sending-gif" />
          ) : (
            <SearchField value={query} onChangeText={setQuery} testID="upload-search" />
          )}
          <FileList
            variant="upload"
            files={rows}
            onRemove={(id) => setQueue((q) => removeFile(q, id))}
            // Only queued rows are tappable, and none while a send runs (it would send the old name).
            onPressRow={sending ? undefined : openRename}
            rowHint={f.rowHint}
            emptyText={emptyText}
            testID="upload-list"
          />
          {sending ? (
            <View testID="upload-running">
              <ProgressBar />
            </View>
          ) : null}
          {hasFailed ? (
            <View style={styles.buttons}>
              <View style={styles.spacer} />
              <Button label={u.retryFailed} onPress={() => void sendQueue('failed')} disabled={!connected} />
            </View>
          ) : (
            <View style={styles.buttons}>
              <Button label={u.clearAll} onPress={() => setQueue([])} disabled={queue.length === 0 || !!sending} />
              <View style={styles.spacer} />
              <Button
                label={u.add}
                icon={<Icon name="folder" size="start" tone={sending ? 'disabled' : 'normal'} />}
                onPress={() => void add()}
                disabled={!!sending}
              />
              <Button label={sending ? u.sending : u.upload} onPress={() => void sendQueue()} disabled={!canUpload} />
            </View>
          )}
          <StatusBar segments={status} time={formatTime(now)} testID="upload-status" />
        </Window>

        <ConfirmWindow
          title={u.backTitle}
          prompt={u.backPrompt}
          note={u.backNote}
          primary={{ label: u.backYes, onPress: goHome }}
          // No stays disabled, as on Home's Upload window: this window can't be dismissed.
          secondary={{ label: u.backNo, onPress: () => {}, disabled: true }}
        />
      </ScrollView>

      {rename ? (
        <RenameDialog
          // A new popup (fresh field) for each file.
          key={rename.fileId}
          fileName={rename.fileName}
          onSubmit={submitRename}
          onCancel={closeRename}
          testID="upload-rename"
        />
      ) : null}
      {popup ? (
        <Dialog
          kind={popup.kind}
          title={popup.title}
          heading={popup.heading}
          message={popup.message}
          primary={{ label: u.ok, onPress: closePopup }}
          testID="upload-dialog"
        />
      ) : null}
    </View>
  );
}

/** The status bar's middle segment while sending: preparing (0) or "Sending n of m". */
function sendingText(sending: Pick<UploadSending, 'current' | 'total'> | null): string | null {
  if (!sending) return null;
  return sending.current === 0 ? u.preparing : u.sendingCount(sending.current, sending.total);
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.xl },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  spacer: { flex: 1 },
});
