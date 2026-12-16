// Sunken strip of `|`-separated segments under a window's content (2010), e.g. Upload's
// "Connected ● | 3 files | 1:51 PM". A segment can carry the green "connected" dot.
// Screen readers hear the segments as one line, without the bars, and hear it again when it
// changes (a polite live region). The `time` (the clock) is read after them as its own
// element and never announced, so the minute ticking over stays quiet.
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { strings } from '@/constants/strings';
import { spacing } from '@/theme';

import { Bevel } from '../primitives/Bevel';
import { Text } from '../primitives/Text';
import { StatusDot } from './StatusDot';

export type StatusSegment = { text: string; dot?: boolean };

type Props = {
  segments: StatusSegment[];
  /** Shown last; read, but not announced when it changes. */
  time?: string;
  testID?: string;
};

function Bar() {
  return (
    <Text variant="caption" tone="muted" importantForAccessibility="no" accessibilityElementsHidden>
      |
    </Text>
  );
}

export function StatusBar({ segments, time, testID }: Props) {
  return (
    <Bevel kind="sunken" innerStyle={styles.inner}>
      <View testID={testID} style={styles.row}>
        <View
          accessible
          accessibilityLabel={strings.ui.statusBarLabel(segments.map((s) => s.text))}
          // Heard when a segment changes (the connection, the count, "Sending 2 of 3").
          accessibilityLiveRegion="polite"
          style={styles.row}
        >
          {segments.map((segment, i) => (
            <Fragment key={i}>
              {i > 0 ? <Bar /> : null}
              <View style={styles.segment}>
                <Text variant="caption">{segment.text}</Text>
                {segment.dot ? <StatusDot testID={testID ? `${testID}-dot-${i}` : undefined} /> : null}
              </View>
            </Fragment>
          ))}
        </View>
        {time ? (
          <>
            <Bar />
            <Text variant="caption" accessible accessibilityLabel={time}>
              {time}
            </Text>
          </>
        ) : null}
      </View>
    </Bevel>
  );
}

const styles = StyleSheet.create({
  inner: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: spacing.md },
  segment: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
