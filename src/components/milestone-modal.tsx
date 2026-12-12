import { AccessibilityInfo, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  ZoomIn,
  useSharedValue,
  useAnimatedProps,
  withTiming,
  withDelay,
  withSequence,
  withSpring,
  useAnimatedStyle,
  Easing,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

import { Confetti } from '@/components/confetti';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  visible: boolean;
  milestone: number;
  goalName: string;
  currentAmount: number;
  targetAmount: number;
  onDismiss: () => void;
};

const INFO: Record<number, { emoji: string; title: string; sub: string; colors: [string, string] }> = {
  25: { emoji: '\uD83C\uDF31', title: 'Quarter way!', sub: 'Great start, keep it up!', colors: ['#10B981', '#059669'] },
  50: { emoji: '\uD83D\uDD25', title: 'Halfway there!', sub: 'You\'re on fire!', colors: ['#F59E0B', '#D97706'] },
  75: { emoji: '\uD83D\uDE80', title: 'Almost there!', sub: 'The finish line is near!', colors: ['#8B5CF6', '#7C3AED'] },
  100: { emoji: '\uD83C\uDFC6', title: 'Mission complete!', sub: 'You did it!', colors: ['#F59E0B', '#D97706'] },
};

const RING_SIZE = 100;
const RING_STROKE = 6;
const RING_R = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRC = 2 * Math.PI * RING_R;

export function MilestoneModal({ visible, milestone, goalName, currentAmount, targetAmount, onDismiss }: Props) {
  const info = INFO[milestone] ?? { emoji: '\uD83C\uDFAF', title: `${milestone}%!`, sub: 'Keep going!', colors: ['#208AEF', '#1565C0'] as [string, string] };
  const isComplete = milestone >= 100;
  const [rm, setRm] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setRm); }, []);

  // Ring animation
  const ringProgress = useSharedValue(0);
  const emojiScale = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      ringProgress.value = 0;
      emojiScale.value = 0;
      setShowConfetti(true);

      // Staggered entrance: ring fills, then emoji bounces in
      ringProgress.value = withDelay(300,
        withTiming(milestone / 100, { duration: 1000, easing: Easing.out(Easing.cubic) }),
      );
      emojiScale.value = withDelay(200,
        withSequence(
          withSpring(1.2, { damping: 6, stiffness: 200 }),
          withSpring(1, { damping: 10, stiffness: 300 }),
        ),
      );

      // Haptic burst pattern (Duolingo-style)
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), 150);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 300);
    }
  }, [visible, milestone, ringProgress, emojiScale]);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRC - ringProgress.value * RING_CIRC,
  }));

  const emojiStyle = useAnimatedStyle(() => ({
    transform: [{ scale: emojiScale.value }],
  }));

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onDismiss}>
      <Animated.View entering={rm ? undefined : FadeIn.duration(250)} style={s.overlay}>
        <Confetti visible={visible} />

        <Animated.View entering={rm ? undefined : ZoomIn.springify().damping(12).stiffness(140)} style={s.card}>
          {/* Emoji with bounce */}
          <Animated.View style={[s.emojiWrap, emojiStyle]}>
            <Animated.Text style={s.emoji}>{info.emoji}</Animated.Text>
          </Animated.View>

          {/* Animated progress ring */}
          <View style={s.ringWrap}>
            <Svg width={RING_SIZE} height={RING_SIZE}>
              <Circle
                cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
                stroke="#F0F0F0" strokeWidth={RING_STROKE} fill="none"
              />
              <AnimatedCircle
                cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
                stroke={isComplete ? '#F59E0B' : info.colors[0]}
                strokeWidth={RING_STROKE} fill="none" strokeLinecap="round"
                strokeDasharray={`${RING_CIRC}`}
                animatedProps={ringProps}
                transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
              />
            </Svg>
            <View style={s.ringInner}>
              <Animated.Text
                entering={rm ? undefined : FadeIn.delay(600).duration(300)}
                style={[s.ringPct, isComplete && { color: '#F59E0B' }]}
              >
                {`${milestone}%`}
              </Animated.Text>
            </View>
          </View>

          {/* Title + details */}
          <Animated.Text
            entering={rm ? undefined : FadeInDown.delay(400).duration(400)}
            style={s.title}
          >
            {info.title}
          </Animated.Text>

          <Animated.View entering={rm ? undefined : FadeInDown.delay(500).duration(400)}>
            <LinearGradient
              colors={info.colors}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={s.goalPill}
            >
              <Animated.Text style={s.goalName} numberOfLines={1}>{goalName}</Animated.Text>
            </LinearGradient>
          </Animated.View>

          <Animated.Text
            entering={rm ? undefined : FadeInDown.delay(600).duration(400)}
            style={s.amounts}
          >
            {`\u20B1 ${currentAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} of \u20B1 ${targetAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          </Animated.Text>

          <Animated.Text
            entering={rm ? undefined : FadeIn.delay(700).duration(400)}
            style={s.sub}
          >
            {info.sub}
          </Animated.Text>

          {/* Action button */}
          <Animated.View
            entering={rm ? undefined : FadeInUp.delay(800).duration(400)}
            style={{ width: '100%', marginTop: 8 }}
          >
            {isComplete ? (
              <View style={s.btnRow}>
                <Pressable style={s.btnLight} onPress={onDismiss}>
                  <Text style={s.btnLightTxt}>{'New mission'}</Text>
                </Pressable>
                <Pressable style={{ flex: 1 }} onPress={onDismiss}>
                  <LinearGradient colors={['#F59E0B', '#D97706']} style={s.btnGrad}>
                    <Text style={s.btnGradTxt}>{'\uD83C\uDF89 Celebrate!'}</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            ) : (
              <Pressable style={{ width: '100%' }} onPress={onDismiss}>
                <LinearGradient colors={info.colors} style={s.btnSingle}>
                  <Text style={s.btnGradTxt}>{'Keep going!'}</Text>
                </LinearGradient>
              </Pressable>
            )}
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', alignItems: 'center', padding: 28 },
  card: { backgroundColor: '#FFF', borderRadius: 28, padding: 28, alignItems: 'center', width: '100%', maxWidth: 320 },

  emojiWrap: { marginBottom: 4 },
  emoji: { fontSize: 48, textAlign: 'center' },

  ringWrap: { alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  ringInner: { position: 'absolute', alignItems: 'center' },
  ringPct: { fontSize: 22, fontWeight: '800', color: '#208AEF', fontFamily: 'Nunito-ExtraBold', fontVariant: ['tabular-nums'] },

  title: { fontSize: 24, fontWeight: '800', color: '#0F1629', textAlign: 'center', fontFamily: 'Nunito-ExtraBold', marginTop: 4 },

  goalPill: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 100, marginTop: 6 },
  goalName: { color: '#FFF', fontSize: 13, fontWeight: '700', fontFamily: 'Nunito-Bold', textAlign: 'center' },

  amounts: { fontSize: 13, color: '#6E7491', textAlign: 'center', fontFamily: 'Nunito-SemiBold', marginTop: 4 },
  sub: { fontSize: 12, color: '#9CA3AF', textAlign: 'center', fontFamily: 'Nunito-Regular', marginTop: 2 },

  btnRow: { flexDirection: 'row', gap: 10, width: '100%' },
  btnGrad: { paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flex: 1 },
  btnSingle: { paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center', width: '100%' },
  btnGradTxt: { color: '#FFF', fontWeight: '700', fontSize: 15, fontFamily: 'Nunito-Bold' },
  btnLight: { flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center', backgroundColor: '#F3F4F6' },
  btnLightTxt: { color: '#374151', fontWeight: '700', fontSize: 15, fontFamily: 'Nunito-Bold' },
});
