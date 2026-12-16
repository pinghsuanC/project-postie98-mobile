// Rename popup (2010, 1070): a file's name without its extension in a TextField, the extension
// the server keeps shown after it in the field, and OK / Cancel. Same frame as Dialog
// (popupStyles): a full-screen overlay, so the screen must hide its own content from screen
// readers and handle Android's Back while it's open (see Dialog's note).
//
// The field drops what the server refuses as it's typed (filterFileStem) and holds at most
// RENAME_MAX_LENGTH characters. OK sends the trimmed name and is off while it's blank or
// unchanged. `busy` (the server is renaming) greys the field and turns off OK, Cancel and ✕;
// `error` shows under the field.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { RENAME_MAX_LENGTH } from '@/constants/config';
import { strings } from '@/constants/strings';
import { filterFileStem, splitFileName } from '@/lib/fileName';
import { spacing } from '@/theme';

import { Button } from '../controls/Button';
import { TextField } from '../controls/TextField';
import { Window } from '../controls/Window';
import { Text } from '../primitives/Text';

import { popupStyles } from './popupStyles';

const r = strings.ui.renameDialog;

type Props = {
  /** The file's current name, extension included. */
  fileName: string;
  /** OK: the new name, trimmed, without the extension. */
  onSubmit: (stem: string) => void;
  /** Cancel or ✕. */
  onCancel: () => void;
  busy?: boolean;
  error?: string;
  testID?: string;
};

export function RenameDialog({ fileName, onSubmit, onCancel, busy = false, error, testID }: Props) {
  const { stem, extension } = splitFileName(fileName);
  const [value, setValue] = useState(stem);
  const id = (part: string) => (testID ? `${testID}-${part}` : undefined);

  const trimmed = value.trim();
  const canSubmit = !busy && trimmed !== '' && trimmed !== stem;

  return (
    <View style={popupStyles.overlay} testID={id('overlay')}>
      <View accessibilityViewIsModal style={popupStyles.window} testID={testID}>
        <Window title={r.title} onClose={busy ? undefined : onCancel} testID={id('window')}>
          <TextField
            label={r.label}
            value={value}
            onChangeText={setValue}
            filter={filterFileStem}
            maxLength={RENAME_MAX_LENGTH}
            editable={!busy}
            autoFocus
            suffix={
              extension ? (
                <Text tone="muted" accessibilityLabel={r.extensionLabel(extension)} testID={id('extension')}>
                  {extension}
                </Text>
              ) : null
            }
          />
          {error ? (
            <Text tone="error" accessibilityLiveRegion="polite" testID={id('error')}>
              {error}
            </Text>
          ) : null}
          {busy ? (
            <Text tone="muted" align="center" accessibilityLiveRegion="polite">
              {r.busy}
            </Text>
          ) : null}
          <View style={[popupStyles.buttons, styles.buttons]}>
            <Button label={r.ok} onPress={() => onSubmit(trimmed)} disabled={!canSubmit} style={popupStyles.button} />
            <Button label={r.cancel} onPress={onCancel} disabled={busy} style={popupStyles.button} />
          </View>
        </Window>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: { marginTop: spacing.sm },
});
