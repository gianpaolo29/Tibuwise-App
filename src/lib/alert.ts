import { Alert } from 'react-native';
import Toast from 'react-native-toast-message';
import * as Haptics from 'expo-haptics';

export const sweet = {
  success(title: string, message?: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Toast.show({ type: 'success', text1: title, text2: message, visibilityTime: 2500 });
  },

  error(title: string, message?: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Toast.show({ type: 'error', text1: title, text2: message, visibilityTime: 3000 });
  },

  warning(title: string, message?: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Toast.show({ type: 'info', text1: title, text2: message, visibilityTime: 2500 });
  },

  confirm(title: string, message?: string, confirmText = 'Yes', cancelText = 'Cancel'): Promise<boolean> {
    return new Promise((resolve) => {
      Alert.alert(title, message, [
        { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmText, onPress: () => resolve(true) },
      ]);
    });
  },

  confirmDestructive(title: string, message?: string, confirmText = 'Yes', cancelText = 'Cancel'): Promise<boolean> {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    return new Promise((resolve) => {
      Alert.alert(title, message, [
        { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
      ]);
    });
  },

  /** Light tap for coin deposit */
  coinTap() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  /** Heavier buzz for milestone */
  milestoneBuzz() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  },
};
