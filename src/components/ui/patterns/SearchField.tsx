// The search field above a file list (2010), on Server status and Upload: a TextField with the
// search icon, the label hidden (the placeholder says it) but still read by screen readers.
import { strings } from '@/constants/strings';

import { Icon } from '../controls/Icon';
import { TextField } from '../controls/TextField';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  /** Also tags the icon as `${testID}-icon`. */
  testID?: string;
};

export function SearchField({ value, onChangeText, testID }: Props) {
  const label = strings.ui.fileList.search;
  return (
    <TextField
      label={label}
      labelHidden
      placeholder={label}
      value={value}
      onChangeText={onChangeText}
      icon={<Icon name="search" size="start" testID={testID ? `${testID}-icon` : undefined} />}
      testID={testID}
    />
  );
}
