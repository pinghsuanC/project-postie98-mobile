// The small "Soon to come" tag on a feature that isn't built yet (2010): pale-yellow tooltip
// fill, 1px black edge, bold caption. Used by GroupBox `soon` and beside disabled buttons.
import { StyleSheet, View } from 'react-native';

import { strings } from '@/constants/strings';
import { borders, colors, spacing } from '@/theme';

import { Text } from '../primitives/Text';

type Props = { testID?: string };

export function SoonTag({ testID }: Props) {
  return (
    <View testID={testID} style={styles.tag}>
      <Text variant="caption" bold>
        {strings.ui.soon}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.tooltip,
    borderWidth: borders.line,
    borderColor: colors.bevelDark,
    paddingHorizontal: spacing.sm,
  },
});
