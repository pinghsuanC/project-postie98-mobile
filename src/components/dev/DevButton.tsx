// Floating yellow DEV button (2010 Testing menu): bottom-right, above screens and popups.
// Its pressable area is the full touch target; the yellow face inside sits in its corner.
// Absolute positioning ignores the root view's padding, so the offset adds the
// safe-area insets itself to stay clear of the system bars.
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bevel, Text } from '@/components/ui';
import { strings } from '@/constants/strings';
import { devColors, layers, sizes, spacing } from '@/theme';

type Props = { onPress: () => void };

export function DevButton({ onPress }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.dev.buttonLabel}
      onPress={onPress}
      style={[styles.touchArea, { right: spacing.md + insets.right, bottom: spacing.md + insets.bottom }]}
    >
      <Bevel kind="raised" fill={devColors.devButton} innerStyle={styles.face} testID="dev-button">
        <Text variant="action">{strings.dev.button}</Text>
      </Bevel>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  touchArea: {
    position: 'absolute',
    minWidth: sizes.touchTarget,
    minHeight: sizes.touchTarget,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    // Above every screen and popup (Android stacks by elevation, iOS by zIndex).
    zIndex: layers.devButton,
    elevation: layers.devButton,
  },
  face: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
});
