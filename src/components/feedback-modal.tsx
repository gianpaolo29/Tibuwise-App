import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useEffect } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

const NB = 'Nunito-ExtraBold';
const NB2 = 'Nunito-Bold';
const NR = 'Nunito-Regular';

import { ThemedText } from '@/components/themed-text';

type FeedbackType = 'success' | 'error' | 'delete';

type Props = {
  visible: boolean;
  type: FeedbackType;
  title: string;
  message?: string;
  buttonText?: string;
  onDismiss: () => void;
};

const THEMES: Record<FeedbackType, {
  colors: [string, string];
  ringColor: string;
  buttonColors: [string, string];
}> = {
  success: {
    colors: ['#10B981', '#059669'],
    ringColor: '#D1FAE5',
    buttonColors: ['#10B981', '#059669'],
  },
  error: {
    colors: ['#EF4444', '#DC2626'],
    ringColor: '#FEE2E2',
    buttonColors: ['#EF4444', '#DC2626'],
  },
  delete: {
    colors: ['#F97316', '#EA580C'],
    ringColor: '#FFF7ED',
    buttonColors: ['#F97316', '#EA580C'],
  },
};

function SuccessIcon() {
  return (
    <Svg width={36} height={36} viewBox="0 0 36 36" fill="none">
      <Path d="M10 18L16 24L26 12" stroke="#FFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function ErrorIcon() {
  return (
    <Svg width={36} height={36} viewBox="0 0 36 36" fill="none">
      <Path d="M12 12L24 24M24 12L12 24" stroke="#FFF" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

function DeleteIcon() {
  return (
    <Svg width={36} height={36} viewBox="0 0 36 36" fill="none">
      <Path d="M11 14H25M14 14V24C14 25.1 14.9 26 16 26H20C21.1 26 22 25.1 22 24V14M15 14V12C15 11.4 15.4 11 16 11H20C20.6 11 21 11.4 21 12V14" stroke="#FFF" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const ICONS: Record<FeedbackType, () => React.JSX.Element> = {
  success: SuccessIcon,
  error: ErrorIcon,
  delete: DeleteIcon,
};

const RING_SIZE = 80;
const RING_STROKE = 4;
const RING_R = (RING_SIZE - RING_STROKE) / 2;

export function FeedbackModal({ visible, type, title, message, buttonText, onDismiss }: Props) {
  const theme = THEMES[type];
  const IconComponent = ICONS[type];

  useEffect(() => {
    if (visible) {
      if (type === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      else if (type === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [visible, type]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={s.overlay}>
        <View style={s.card}>
          {/* Icon */}
          <View style={s.iconArea}>
            <Svg width={RING_SIZE} height={RING_SIZE} style={s.ringSvg}>
              <Circle
                cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
                stroke={theme.ringColor} strokeWidth={RING_STROKE} fill="none"
              />
              <Circle
                cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
                stroke={theme.colors[0]} strokeWidth={RING_STROKE} fill="none"
                strokeLinecap="round"
              />
            </Svg>
            <LinearGradient colors={theme.colors} style={s.iconGrad}>
              <IconComponent />
            </LinearGradient>
          </View>

          {/* Text */}
          <ThemedText style={s.title}>{title}</ThemedText>
          {message ? <ThemedText style={s.message}>{message}</ThemedText> : null}

          {/* Button */}
          <Pressable onPress={onDismiss} style={{ width: '100%', marginTop: 16 }}>
            <LinearGradient colors={theme.buttonColors} style={s.btn}>
              <ThemedText style={s.btnTxt}>{buttonText ?? 'OK'}</ThemedText>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ── Imperative API ──

type FeedbackState = {
  visible: boolean;
  type: FeedbackType;
  title: string;
  message?: string;
  buttonText?: string;
};

let _setState: ((s: FeedbackState) => void) | null = null;
let _resolve: (() => void) | null = null;

export function registerFeedbackModal(setter: (s: FeedbackState) => void) {
  _setState = setter;
}

export function showFeedback(opts: {
  type: FeedbackType;
  title: string;
  message?: string;
  buttonText?: string;
}): Promise<void> {
  return new Promise((resolve) => {
    _resolve = resolve;
    _setState?.({ visible: true, ...opts });
  });
}

export function dismissFeedback() {
  _resolve?.();
  _resolve = null;
  _setState?.({ visible: false, type: 'success', title: '' });
}

const s = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center', alignItems: 'center', padding: 32,
  },
  card: {
    backgroundColor: '#FFF', borderRadius: 24,
    paddingHorizontal: 28, paddingTop: 28, paddingBottom: 24,
    alignItems: 'center', width: '100%', maxWidth: 300,
  },

  iconArea: {
    width: RING_SIZE, height: RING_SIZE,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 12,
  },
  ringSvg: { position: 'absolute' },
  iconGrad: {
    width: 56, height: 56, borderRadius: 28,
    alignItems: 'center', justifyContent: 'center',
  },

  title: {
    fontSize: 20, fontFamily: NB, color: '#1F2937',
    textAlign: 'center',
  },
  message: {
    fontSize: 13, fontFamily: NR, color: '#6B7280',
    textAlign: 'center', lineHeight: 19, marginTop: 6,
  },

  btn: { paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  btnTxt: { fontSize: 15, fontFamily: NB2, color: '#FFF' },
});
