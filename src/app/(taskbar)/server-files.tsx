// Server files, "Server status" (context/details/1070): the files this phone sent that the PC
// hasn't downloaded yet, from GET /files/sent, with search, loading and failure looks, and
// Back to Home, and a status bar like Upload's: the connection, the file count and the time.
// A tap on a file opens the rename popup (RenameDialog); its state, the request and the error
// Dialog are in lib/useRenameFile.ts (1070, Rename). A testing-menu state shows a mock list
// instead of calling the server.
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getSentFiles } from '@/api/files';
import type { SentFile } from '@/api/types';
import { mockSentFiles } from '@/components/dev/mockSentFiles';
import {
  Button,
  Dialog,
  FileList,
  Gif,
  Icon,
  RenameDialog,
  StatusBar,
  TextField,
  Window,
  type FileRow,
  type StatusSegment,
} from '@/components/ui';
import { ServerFilesState } from '@/constants/screenStates';
import { strings } from '@/constants/strings';
import { formatTime } from '@/lib/format';
import { useScreenState } from '@/lib/screenState';
import { matchesName } from '@/lib/search';
import { connectionSegment, useConnection } from '@/lib/useConnection';
import { useNow } from '@/lib/useNow';
import { useRenameFile } from '@/lib/useRenameFile';
import { spacing } from '@/theme';

const s = strings.serverFiles;
const f = strings.ui.fileList;

type Load = { kind: 'loading' } | { kind: 'failed' } | { kind: 'loaded'; files: SentFile[] };

const toRow = (file: SentFile): FileRow => ({
  id: file.file_id,
  name: file.file_name,
  size: file.size,
  createdAt: file.created_at,
  status: strings.format.fileStatus[file.status],
});

const goHome = () => router.dismissTo('/home');

export default function ServerFiles() {
  const testState = useScreenState(ServerFilesState);
  const now = useNow();
  const [loaded, setLoaded] = useState<Load>({ kind: 'loading' });
  const [query, setQuery] = useState('');
  const { connection, recheck } = useConnection(!!testState);
  // Load once when the screen opens (it starts in 'loading'). Written out here rather than
  // calling reload(): an effect may only set state in a callback (react-hooks/set-state-in-effect).
  // A load that ends after the screen has closed is harmless: React ignores the update.
  useEffect(() => {
    if (testState) return;
    getSentFiles().then(
      (files) => setLoaded({ kind: 'loaded', files }),
      () => setLoaded({ kind: 'failed' }),
    );
  }, [testState]);

  // Loads the list again, with "Loading…" meanwhile (Retry, and after a 404 / 409 rename).
  const reload = useCallback(async () => {
    setLoaded({ kind: 'loading' });
    try {
      setLoaded({ kind: 'loaded', files: await getSentFiles() });
    } catch {
      setLoaded({ kind: 'failed' });
    }
  }, []);

  // Retry loads the list and checks the connection again (for the status bar).
  const retry = useCallback(async () => {
    void recheck();
    await reload();
  }, [recheck, reload]);

  // A testing-menu state shows its mock list; the mock's times follow the clock.
  const load: Load = testState
    ? { kind: 'loaded', files: testState === ServerFilesState.EMPTY ? [] : mockSentFiles(now) }
    : loaded;

  const files = load.kind === 'loaded' ? load.files : [];
  const rows = files.filter((file) => matchesName(file.file_name, query)).map(toRow);

  // A renamed file keeps its place; only its name changes, and search uses the new one.
  const renamed = useCallback((fileId: string, fileName: string) => {
    setLoaded((current) =>
      current.kind === 'loaded'
        ? { ...current, files: current.files.map((f) => (f.file_id === fileId ? { ...f, file_name: fileName } : f)) }
        : current,
    );
  }, []);

  const { rename, notice, openRename, closeRename, closeNotice, submitRename } = useRenameFile({
    testState,
    now,
    files,
    reload,
    onRenamed: renamed,
  });

  const emptyText =
    load.kind === 'loading'
      ? s.loading
      : load.kind === 'failed'
        ? s.loadError
        : files.length === 0
          ? s.empty
          : f.noMatch(query.trim());

  // As on Upload: connection · "N files" (once loaded) · the time.
  const status: StatusSegment[] = [
    connectionSegment(connection),
    ...(load.kind === 'loaded' ? [{ text: f.fileCount(files.length) }] : []),
    // The clock is read, but not announced each minute (StatusBar, 2010).
    { text: formatTime(now), live: false },
  ];

  return (
    <View style={styles.screen}>
      <ScrollView
        testID="server-files-content"
        // While a popup is open, keep TalkBack inside it (2010 "Dialog and screen readers").
        importantForAccessibility={rename || notice ? 'no-hide-descendants' : 'auto'}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Gif slot="banner" size="large" testID="server-files-gif" />
        <Window title={s.title} onClose={goHome}>
          <TextField
            label={f.search}
            labelHidden
            placeholder={f.search}
            value={query}
            onChangeText={setQuery}
            icon={<Icon name="search" size="start" />}
          />
          <FileList
            files={rows}
            emptyText={emptyText}
            now={now}
            onPressRow={openRename}
            rowHint={f.rowHint}
            testID="server-files-list"
          />
          <View style={styles.buttons}>
            {load.kind === 'failed' ? <Button label={s.retry} onPress={() => void retry()} /> : null}
            <Button label={s.back} onPress={goHome} />
          </View>
          <StatusBar segments={status} testID="server-files-status" />
        </Window>
      </ScrollView>
      {rename ? (
        <RenameDialog
          // A new popup (fresh field) for each file.
          key={rename.fileId}
          fileName={rename.fileName}
          busy={rename.busy}
          error={rename.error}
          onSubmit={(stem) => void submitRename(stem)}
          onCancel={closeRename}
          testID="rename-dialog"
        />
      ) : null}
      {notice ? (
        <Dialog
          kind="error"
          message={s.rename[notice]}
          primary={{ label: s.rename.ok, onPress: closeNotice }}
          testID="rename-notice"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.xl },
  buttons: { flexDirection: 'row', justifyContent: 'center', gap: spacing.lg },
});
