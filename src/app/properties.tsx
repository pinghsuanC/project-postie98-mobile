// Properties (context/details/1110): a read-only sheet of the user, this phone, the paired PC,
// the file server and the app. The server's status comes from the same connection check as
// Server status; a phone that isn't registered skips it. Unpair and Storage aren't built yet:
// greyed out with "Soon to come". Delete registry from server (context/details/1055) asks first,
// then unregisters and goes to the server-config screen. The testing menu's not-paired look
// shows the prototype's Unknown / N/A sheet without checking.
import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button, Dialog, GroupBox, ProgressBar, PropertyRow, Text, Window } from '@/components/ui';
import { STORAGE_LIMIT_GB } from '@/constants/config';
import { PropertiesState } from '@/constants/screenStates';
import { strings } from '@/constants/strings';
import {
  appInfo,
  maskDeviceId,
  orNotApplicable,
  orUnknown,
  serverAddress,
  serverStatus,
} from '@/lib/properties';
import { useScreenState } from '@/lib/screenState';
import { unregisterPhone, type UnregisterOutcome } from '@/lib/unregister';
import { useResetHistory } from '@/lib/useResetHistory';
import { useConnection } from '@/lib/useConnection';
import { usePopupBack } from '@/lib/usePopupBack';
import { useSession } from '@/state/session';
import { spacing } from '@/theme';

const p = strings.properties;
const u = p.unregister;

/** The Delete registry popup: the question (sending once Yes is pressed), or a failure. */
type UnregisterDialog = { kind: 'confirm'; sending: boolean } | Exclude<UnregisterOutcome, { kind: 'done' }>;

/** Back to where Properties was opened from; Home when there's nothing behind it. */
const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

export default function Properties() {
  const testState = useScreenState(PropertiesState);
  const notPairedLook = testState === PropertiesState.NOT_PAIRED;

  const deviceId = useSession((s) => s.deviceId);
  const userName = useSession((s) => s.userName);
  const deviceName = useSession((s) => s.deviceName);
  const pcName = useSession((s) => s.pairedWith?.pcName ?? null);

  const registered = deviceId !== null && !notPairedLook;
  const { connection } = useConnection(!registered);
  const status = serverStatus(registered, connection);
  const app = appInfo();
  const { dialog, openConfirm, closeDialog, confirm } = useUnregisterDialog();

  // The testing menu's look leaves every session value out, as the unpaired prototype.
  const shown = notPairedLook
    ? { userName: null, deviceName: null, deviceId: null, pcName: null, address: null }
    : { userName, deviceName, deviceId, pcName, address: serverAddress() };

  return (
    <View style={styles.screen}>
      <ScrollView
        testID="properties-content"
        // While a dialog is open, keep TalkBack inside it (2010 "Dialog and screen readers").
        importantForAccessibility={dialog ? 'no-hide-descendants' : 'auto'}
        contentContainerStyle={styles.content}
      >
        <Window title={p.title} onClose={goBack}>
          <GroupBox label={p.groups.you}>
            <PropertyRow label={p.rows.name} value={orUnknown(shown.userName)} />
          </GroupBox>

          <GroupBox label={p.groups.phone}>
            <PropertyRow label={p.rows.name} value={orUnknown(shown.deviceName)} />
            <PropertyRow
              label={p.rows.deviceId}
              value={shown.deviceId ? maskDeviceId(shown.deviceId) : p.notApplicable}
              mono
            />
          </GroupBox>

          <GroupBox label={p.groups.pc}>
            <PropertyRow
              label={p.rows.name}
              value={orNotApplicable(shown.pcName)}
              action={<Button label={p.unpair} onPress={() => {}} disabled />}
            />
          </GroupBox>

          <GroupBox label={p.groups.server}>
            <PropertyRow label={p.rows.address} value={orUnknown(shown.address)} mono />
            <PropertyRow
              label={p.rows.status}
              value={notPairedLook ? p.notApplicable : status.text}
              dot={!notPairedLook && status.dot}
            />
          </GroupBox>

          <GroupBox label={p.groups.storage} soon>
            <ProgressBar value={0} />
            <Text variant="caption" tone="disabled">
              {p.storageUsed(STORAGE_LIMIT_GB)}
            </Text>
          </GroupBox>

          <GroupBox label={p.groups.about}>
            <PropertyRow label={p.rows.app} value={orUnknown(app.name)} />
            <PropertyRow label={p.rows.version} value={orUnknown(app.version)} mono />
          </GroupBox>

          <Button label={p.deleteRegistry} variant="large" onPress={openConfirm} disabled={!registered} />

          <View style={styles.backRow}>
            <Button label={p.back} onPress={goBack} />
          </View>
        </Window>
      </ScrollView>
      {/* A new Dialog per outcome (`key`), so its focus effect runs and TalkBack reads the error. */}
      {dialog ? <UnregisterPopup key={dialog.kind} dialog={dialog} onConfirm={confirm} onClose={closeDialog} /> : null}
    </View>
  );
}

/** The server-config screen's route (src/app/update-server-config.tsx). */
const SERVER_CONFIG_ROUTE = 'update-server-config';

/**
 * The Delete registry popup's state. Yes unregisters; while that runs the popup can't be closed
 * (buttons, ✕ and Android Back are all off). Done makes the server-config screen the only one
 * in the history (Home included), so Back can't return to a phone that no longer exists.
 */
function useUnregisterDialog() {
  const resetTo = useResetHistory();
  const [dialog, setDialog] = useState<UnregisterDialog | null>(null);
  const sending = useRef(false);

  const openConfirm = useCallback(() => setDialog({ kind: 'confirm', sending: false }), []);
  const closeDialog = useCallback(() => {
    if (!sending.current) setDialog(null);
  }, []);

  const confirm = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    setDialog({ kind: 'confirm', sending: true });
    const outcome = await unregisterPhone();
    sending.current = false;
    if (outcome.kind === 'done') {
      resetTo(SERVER_CONFIG_ROUTE);
      return;
    }
    setDialog(outcome);
  }, [resetTo]);

  // While a dialog is open, Android's Back closes it (or, while sending, does nothing).
  usePopupBack(!!dialog, closeDialog);

  return { dialog, openConfirm, closeDialog, confirm };
}

function UnregisterPopup({
  dialog,
  onConfirm,
  onClose,
}: {
  dialog: UnregisterDialog;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const testID = 'unregister-dialog';
  const ok = { label: u.ok, onPress: onClose };
  switch (dialog.kind) {
    case 'confirm':
      return (
        <Dialog
          kind="warning"
          heading={u.heading}
          message={u.confirm}
          // Start the request without handing its promise to the press handler.
          primary={{ label: u.yes, onPress: () => void onConfirm() }}
          secondary={{ label: u.no, onPress: onClose }}
          disabled={dialog.sending}
          testID={testID}
        />
      );
    case 'filesWaiting':
      return <Dialog kind="error" message={u.filesWaiting} primary={ok} testID={testID} />;
    case 'unreachable':
      return <Dialog kind="error" message={u.unreachable} primary={ok} testID={testID} />;
    case 'refused':
      return <Dialog kind="error" message={strings.serverAccess.refused} primary={ok} testID={testID} />;
    case 'rejected':
      return (
        <Dialog
          kind="error"
          message={u.failed}
          code={dialog.status}
          details={dialog.detail}
          primary={ok}
          testID={testID}
        />
      );
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg },
  backRow: { flexDirection: 'row', justifyContent: 'flex-end' },
});
