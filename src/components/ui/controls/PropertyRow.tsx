// A label/value row with a fixed label column, so values line up across groups (2010).
// Label and value are one screen-reader stop ("Name, friend"); an action (e.g. a button)
// sits at the right as its own stop.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { strings } from '@/constants/strings';
import { sizes, spacing } from '@/theme';

import { Text } from '../primitives/Text';
import { StatusDot } from './StatusDot';

type Props = {
  label: string;
  value: string;
  /** Technical values (device ID, address) in the mono font (2020). */
  mono?: boolean;
  /** The green "connected" dot after the value. */
  dot?: boolean;
  action?: ReactNode;
  testID?: string;
};

export function PropertyRow({ label, value, mono = false, dot = false, action, testID }: Props) {
  return (
    <View testID={testID} style={styles.row}>
      <View accessible accessibilityLabel={strings.ui.propertyRow.label(label, value)} style={styles.pair}>
        <View testID={testID ? `${testID}-label` : undefined} style={styles.label}>
          <Text variant="label" tone="muted">
            {label}
          </Text>
        </View>
        <View style={styles.value}>
          <Text variant={mono ? 'mono' : 'body'} tone="normal">
            {value}
          </Text>
          {dot ? <StatusDot testID={testID ? `${testID}-dot` : undefined} /> : null}
        </View>
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pair: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  label: { width: sizes.propertyLabelWidth },
  value: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
