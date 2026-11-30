import { Alert, AlertButton } from 'react-native';
import { tr } from '../i18n';

/** Alert.alert in the app language (each line of the message is translated). */
export function alert(title: string, message?: string, buttons?: AlertButton[]) {
  const msg = message?.split('\n').map((l) => tr(l)).join('\n');
  Alert.alert(tr(title), msg, buttons?.map((b) => ({ ...b, text: b.text ? tr(b.text) : b.text })));
}
