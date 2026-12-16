// Sunken strip of `|`-separated segments under a window's content (2010), e.g. Upload's
// "Connected ● | 3 files | 1:51 PM". A segment can carry the green "connected" dot.
// Screen readers hear the segments as one line, without the bars, and hear it again when it
// changes (a polite live region). A `live: false` segment (the clock) is read in its own
// element after the rest and never announced, so the minute ticking over stays quiet.
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { Bevel } from '../primitives/Bevel';
import { Text } from '../primitives/Text';
import { StatusDot } from './StatusDot';

export type StatusSegment = { text: string; dot?: boolean; live?: false };

type Props = {
  segments: StatusSegment[];
  testID?: string;
};

/** Each segment with its place in the bar, so the dots keep their `-dot-<i>` ids. */
type Placed = { segment: StatusSegment; index: number };

/** Next segments of the same kind (live or quiet) make one element for screen readers. */
function runsOf(segments: StatusSegment[]): Placed[][] {
  const runs: Placed[][] = [];
  segments.forEach((segment, index) => {
    const last = runs[runs.length - 1];
    if (last && (last[0].segment.live !== false) === (segment.live !== false)) last.push({ segment, index });
    else runs.push([{ segment, index }]);
  });
  return runs;
}

function Bar() {
  return (
    <Text variant="caption" tone="muted" importantForAccessibility="no" accessibilityElementsHidden>
      |
    </Text>
  );
}

export function StatusBar({ segments, testID }: Props) {
  return (
    <Bevel kind="sunken" innerStyle={styles.inner}>
      <View testID={testID} style={styles.row}>
        {runsOf(segments).map((run, r) => (
          <Fragment key={run[0].index}>
            {r > 0 ? <Bar /> : null}
            <View
              accessible
              accessibilityLabel={run.map(({ segment }) => segment.text).join(', ')}
              // Heard when a segment changes (the connection, the count, "Sending 2 of 3").
              accessibilityLiveRegion={run[0].segment.live === false ? undefined : 'polite'}
              style={styles.row}
            >
              {run.map(({ segment, index }, i) => (
                <Fragment key={index}>
                  {i > 0 ? <Bar /> : null}
                  <View style={styles.segment}>
                    <Text variant="caption">{segment.text}</Text>
                    {segment.dot ? <StatusDot testID={testID ? `${testID}-dot-${index}` : undefined} /> : null}
                  </View>
                </Fragment>
              ))}
            </View>
          </Fragment>
        ))}
      </View>
    </Bevel>
  );
}

const styles = StyleSheet.create({
  inner: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: spacing.md },
  segment: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
