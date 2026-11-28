// Bottom strip with the Start-style Properties button (2010), shown by the (taskbar) layout.
// It reaches the screen's bottom edge: it grows taller by the bottom inset (Android's
// navigation buttons or gesture bar), so its grey fills that area and the button stays above it.
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '@/constants/strings';
import { borders, colors, sizes, spacing } from '@/theme';

import { Button } from '../controls/Button';
import { Icon } from '../controls/Icon';

type Props = {
  onProperties: () => void;
  testID?: string;
};

export function Taskbar({ onProperties, testID }: Props) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      testID={testID}
      style={[styles.bar, { minHeight: sizes.taskbarHeight + bottom, paddingBottom: spacing.xs + bottom }]}
    >
      <Button
        variant="start"
        label={strings.taskbar.properties}
        icon={<Icon name="gear" size="start" testID={testID ? `${testID}-gear` : undefined} />}
        onPress={onProperties}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
    backgroundColor: colors.face,
    borderTopWidth: borders.line * 2,
    borderTopColor: colors.bevelLight,
  },
});
