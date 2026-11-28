import { AccessibilityInfo, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

type Props = {
  visible: boolean;
  milestone: number;
  goalName: string;
  currentAmount: number;
  targetAmount: number;
  onDismiss: () => void;
};

const INFO: Record<number, { emoji: string; title: string }> = {
  25: { emoji: '🌱', title: 'Quarter way!' },
  50: { emoji: '🔥', title: 'Halfway there!' },
  75: { emoji: '🚀', title: 'Almost there!' },
  100: { emoji: '🏆', title: 'Mission complete!' },
};

export function MilestoneModal({ visible, milestone, goalName, currentAmount, targetAmount, onDismiss }: Props) {
  const info = INFO[milestone] ?? { emoji: '🎯', title: `${milestone}%!` };
  const isComplete = milestone >= 100;

  const [rm, setRm] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setRm); }, []);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onDismiss}>
      <Animated.View entering={rm ? undefined : FadeIn.duration(200)} style={s.overlay}>
        <Animated.View entering={rm ? undefined : ZoomIn.springify().damping(14)} style={s.card}>
          <Animated.Text style={{ fontSize: 44, textAlign: 'center', marginBottom: 8 }}>{info.emoji}</Animated.Text>

          <View style={[s.ring, isComplete && { borderColor: '#F59E0B' }]}>
            <Animated.Text style={[s.pct, isComplete && { color: '#F59E0B' }]}>{`${milestone}%`}</Animated.Text>
          </View>

          <Animated.Text style={s.title}>{info.title}</Animated.Text>
          <Animated.Text style={s.goal}>{goalName}</Animated.Text>
          <Animated.Text style={s.sub}>
            {`₱${currentAmount.toLocaleString()} of ₱${targetAmount.toLocaleString()}`}
          </Animated.Text>

          {isComplete ? (
            <View style={s.btnRow}>
              <Pressable style={s.btnLight} onPress={onDismiss}>
                <Animated.Text style={s.btnLightTxt}>{'New mission'}</Animated.Text>
              </Pressable>
              <Pressable onPress={onDismiss}>
                <LinearGradient colors={['#141B34', '#1E2745']} style={s.btnDark}>
                  <Animated.Text style={s.btnDarkTxt}>{'Empty jar'}</Animated.Text>
                </LinearGradient>
              </Pressable>
            </View>
          ) : (
            <Pressable style={{ width: '100%' }} onPress={onDismiss}>
              <LinearGradient colors={['#5046E5', '#7B74F0']} style={[s.btnDark, { width: '100%' }]}>
                <Animated.Text style={s.btnDarkTxt}>{'Keep going!'}</Animated.Text>
              </LinearGradient>
            </Pressable>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15,22,41,0.7)', justifyContent: 'center', alignItems: 'center', padding: 32 },
  card: { backgroundColor: '#FFF', borderRadius: 28, padding: 32, alignItems: 'center', gap: 6, width: '100%', maxWidth: 300 },
  ring: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: '#5046E5', alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  pct: { fontSize: 24, fontWeight: '800', color: '#5046E5', fontFamily: 'Nunito-ExtraBold', fontVariant: ['tabular-nums'] },
  title: { fontSize: 24, fontWeight: '800', color: '#0F1629', textAlign: 'center', fontFamily: 'Nunito-ExtraBold' },
  goal: { fontSize: 14, fontWeight: '600', color: '#5046E5', textAlign: 'center', fontFamily: 'Nunito-SemiBold' },
  sub: { fontSize: 13, color: '#6E7491', textAlign: 'center', fontFamily: 'Nunito-SemiBold' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 20, width: '100%' },
  btnDark: { flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center' },
  btnDarkTxt: { color: '#FFF', fontWeight: '700', fontSize: 15, fontFamily: 'Nunito-Bold' },
  btnLight: { flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center', backgroundColor: '#E4E8F4' },
  btnLightTxt: { color: '#141B34', fontWeight: '700', fontSize: 15, fontFamily: 'Nunito-Bold' },
});
