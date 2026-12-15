// The modal popups' shared frame (2010 Dialog, RenameDialog): a full-screen overlay, not an RN
// `Modal` (a Modal is its own native window and would cover the DEV button), with no dimming,
// as in the prototype, and the popup's window centred at the dialog width.
import { StyleSheet } from 'react-native';

import { layers, sizes, spacing } from '@/theme';

export const popupStyles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    zIndex: layers.dialog,
    elevation: layers.dialog,
  },
  window: { width: sizes.dialogWidth, maxWidth: '100%' },
  buttons: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md },
  button: { minWidth: sizes.dialogButtonWidth },
});
