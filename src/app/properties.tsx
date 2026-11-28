// Properties (context/details/1110): a read-only sheet of the user, this phone, the paired PC,
// the file server and the app. The server's status comes from the same connection check as
// Server status; a phone that isn't registered skips it. Unpair, Storage and Delete registry
// aren't built yet: greyed out with "Soon to come". The testing menu's not-paired look shows
// the prototype's Unknown / N/A sheet without checking.
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button, GroupBox, ProgressBar, PropertyRow, SoonTag, Text, Window } from '@/components/ui';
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
import { useConnection } from '@/lib/useConnection';
import { useSession } from '@/state/session';
import { spacing } from '@/theme';

const p = strings.properties;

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

  // The testing menu's look leaves every session value out, as the unpaired prototype.
  const shown = notPairedLook
    ? { userName: null, deviceName: null, deviceId: null, pcName: null, address: null }
    : { userName, deviceName, deviceId, pcName, address: serverAddress() };

  return (
    <ScrollView contentContainerStyle={styles.content}>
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

        <View style={styles.deleteRow}>
          <View style={styles.deleteButton}>
            <Button label={p.deleteRegistry} variant="large" onPress={() => {}} disabled hint={strings.ui.soon} />
          </View>
          {/* The button's hint already says it: screen readers skip the drawn tag. */}
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <SoonTag />
          </View>
        </View>

        <View style={styles.backRow}>
          <Button label={p.back} onPress={goBack} />
        </View>
      </Window>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
  deleteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  deleteButton: { flex: 1 },
  backRow: { flexDirection: 'row', justifyContent: 'flex-end' },
});
