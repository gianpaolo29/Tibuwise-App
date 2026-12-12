import Toast from 'react-native-toast-message';
import * as Haptics from 'expo-haptics';
import { showConfirm } from '@/components/confirm-sheet';
import { showFeedback } from '@/components/feedback-modal';

export const sweet = {
  /** Toast notification — lightweight, auto-dismissing */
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

  /** Premium modal pop-ups — for important moments */
  successModal(title: string, message?: string, buttonText?: string) {
    return showFeedback({ type: 'success', title, message, buttonText: buttonText ?? 'Done' });
  },

  errorModal(title: string, message?: string, buttonText?: string) {
    return showFeedback({ type: 'error', title, message, buttonText: buttonText ?? 'Try Again' });
  },

  deleteModal(title: string, message?: string, buttonText?: string) {
    return showFeedback({ type: 'delete', title, message, buttonText: buttonText ?? 'OK' });
  },

  /** Bottom-sheet confirmation dialogs */
  confirm(title: string, message?: string, confirmText = 'Yes', cancelText = 'Cancel'): Promise<boolean> {
    return showConfirm({ title, message, confirmText, cancelText, icon: 'help-circle' });
  },

  confirmDestructive(title: string, message?: string, confirmText = 'Yes', cancelText = 'Cancel'): Promise<boolean> {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    return showConfirm({ title, message, confirmText, cancelText, danger: true, icon: 'alert-triangle' });
  },

  /** Haptics only */
  coinTap() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  milestoneBuzz() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  },
};
