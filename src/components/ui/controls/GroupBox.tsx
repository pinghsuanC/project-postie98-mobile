// Etched box with its label sitting on the top line (2010). `soon` greys the label and adds
// the "Soon to come" tag; the label (and tag) is one header for screen readers.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { strings } from '@/constants/strings';
import { colors, spacing } from '@/theme';

import { Bevel } from '../primitives/Bevel';
import { Text } from '../primitives/Text';
import { SoonTag } from './SoonTag';

type Props = {
  label: string;
  /** Not built yet: greyed label and the "Soon to come" tag. */
  soon?: boolean;
  children?: ReactNode;
  testID?: string;
};

export function GroupBox({ label, soon = false, children, testID }: Props) {
  return (
    <View testID={testID} style={styles.root}>
      <Bevel kind="etched" style={styles.box} innerStyle={styles.body}>
        {children}
      </Bevel>
      {/* Drawn over the top line, on the face colour, so the line stops behind the label. */}
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={soon ? `${label}, ${strings.ui.soon}` : label}
        style={styles.legend}
      >
        <View style={styles.legendText}>
          <Text variant="label" tone={soon ? 'disabled' : 'normal'}>
            {label}
          </Text>
        </View>
        {soon ? <SoonTag /> : null}
      </View>
    </View>
  );
}

/** The label's line height sits half above the box's top edge. */
const LEGEND_OFFSET = spacing.md;

const styles = StyleSheet.create({
  root: { paddingTop: LEGEND_OFFSET },
  box: { flexGrow: 1 },
  body: { paddingTop: spacing.lg, paddingBottom: spacing.md, paddingHorizontal: spacing.md, gap: spacing.sm },
  legend: {
    position: 'absolute',
    top: 0,
    left: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  legendText: { backgroundColor: colors.face, paddingHorizontal: spacing.xs },
});
