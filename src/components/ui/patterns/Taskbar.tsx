// Bottom strip with the Start-style Properties button (2010), shown by the (taskbar) layout.
// It reaches the screen's bottom edge: it grows taller by the bottom inset (Android's
// navigation buttons or gesture bar), and the Properties button fills it, top to bottom, with
// its label and gear centred in the middle.
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '@/constants/strings';
import { borders, colors, sizes, spacing } from '@/theme';

import { Button } from '../controls/Button';
import { Icon } from '../controls/Icon';

type Props = {
  onProperties: () => void;
  /** A popup is open on the screen above: Properties is off and the bar hidden from screen readers. */
  disabled?: boolean;
  testID?: string;
};

export function Taskbar({ onProperties, disabled = false, testID }: Props) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      testID={testID}
      // A fixed height: the start button grows to fill the bar, so an open-ended one would let it
      // stretch the bar over the whole screen.
      style={[styles.bar, { height: sizes.taskbarHeight + bottom }]}
      // While a popup is open, TalkBack stays inside it (2010 "Dialog and screen readers").
      importantForAccessibility={disabled ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={disabled}
    >
      <Button
        variant="start"
        label={strings.taskbar.properties}
        icon={<Icon name="gear" size="start" testID={testID ? `${testID}-gear` : undefined} />}
        onPress={onProperties}
        disabled={disabled}
        testID={testID ? `${testID}-button` : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
    backgroundColor: colors.face,
    borderTopWidth: borders.line * 2,
    borderTopColor: colors.bevelLight,
  },
});
