// The small green "connected" dot after a status text (2010), in StatusBar segments and
// PropertyRow values. Decorative: the text beside it already says "Connected".
import { StyleSheet, View } from 'react-native';

import { colors, sizes } from '@/theme';

type Props = { testID?: string };

export function StatusDot({ testID }: Props) {
  return <View testID={testID} style={styles.dot} />;
}

const styles = StyleSheet.create({
  dot: {
    width: sizes.statusDot,
    height: sizes.statusDot,
    borderRadius: sizes.statusDot / 2,
    backgroundColor: colors.success,
  },
});
