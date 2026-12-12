import { AccessibilityInfo, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

import { Confetti } from '@/components/confetti';

type Props = {
  visible: boolean;
  level: number;
  title: string;
  onDismiss: () => void;
};

// Level colors — each level gets a unique gradient (Apple Fitness-style)
const LEVEL_THEMES: Record<number, { colors: [string, string]; glow: string }> = {
  1: { colors: ['#60A5FA', '#3B82F6'], glow: '#3B82F6' },
  2: { colors: ['#34D399', '#10B981'], glow: '#10B981' },
  3: { colors: ['#FBBF24', '#F59E0B'], glow: '#F59E0B' },
  4: { colors: ['#F97316', '#EA580C'], glow: '#EA580C' },
  5: { colors: ['#A78BFA', '#8B5CF6'], glow: '#8B5CF6' },
  6: { colors: ['#F472B6', '#EC4899'], glow: '#EC4899' },
  7: { colors: ['#FFD700', '#FFA500'], glow: '#FFD700' },
};

const RING_SIZE = 120;
const RING_STROKE = 8;
const RING_R = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRC = 2 * Math.PI * RING_R;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function LevelUpModal({ visible, level, title, onDismiss }: Props) {
  const theme = LEVEL_THEMES[level] ?? LEVEL_THEMES[1];
  const [rm, setRm] = useState(false);

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setRm); }, []);

  // Animations
  const badgeScale = useSharedValue(0);
  const badgeRotate = useSharedValue(-30);
  const ringProgress = useSharedValue(0);
  const glowOpacity = useSharedValue(0);
  const shineX = useSharedValue(-1);

  useEffect(() => {
    if (visible) {
      badgeScale.value = 0;
      badgeRotate.value = -30;
      ringProgress.value = 0;
      glowOpacity.value = 0;
      shineX.value = -1;

      // Ring fills up with satisfying timing
      ringProgress.value = withDelay(200,
        withTiming(1, { duration: 1200, easing: Easing.out(Easing.cubic) }),
      );

      // Badge bounces in with rotation (Duolingo-style)
      badgeScale.value = withDelay(400,
        withSequence(
          withSpring(1.15, { damping: 5, stiffness: 180 }),
          withSpring(1, { damping: 8, stiffness: 200 }),
        ),
      );
      badgeRotate.value = withDelay(400,
        withSpring(0, { damping: 8, stiffness: 120 }),
      );

      // Glow pulse
      glowOpacity.value = withDelay(600,
        withSequence(
          withTiming(0.6, { duration: 400 }),
          withTiming(0.2, { duration: 600 }),
          withTiming(0.4, { duration: 800 }),
        ),
      );

      // Shine sweep
      shineX.value = withDelay(800,
        withTiming(1, { duration: 800, easing: Easing.inOut(Easing.cubic) }),
      );

      // Haptic celebration burst
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 200);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), 400);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 600);
    }
  }, [visible, badgeScale, badgeRotate, ringProgress, glowOpacity, shineX]);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRC - ringProgress.value * RING_CIRC,
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: badgeScale.value },
      { rotate: `${badgeRotate.value}deg` },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onDismiss}>
      <Animated.View entering={rm ? undefined : FadeIn.duration(250)} style={s.overlay}>
        <Confetti visible={visible} />

        <Animated.View entering={rm ? undefined : FadeInDown.springify().damping(14)} style={s.card}>
          {/* LEVEL UP label */}
          <Animated.View entering={rm ? undefined : FadeIn.delay(200).duration(300)}>
            <View style={s.labelPill}>
              <Animated.Text style={s.labelTxt}>LEVEL UP!</Animated.Text>
            </View>
          </Animated.View>

          {/* Badge with ring */}
          <View style={s.badgeArea}>
            {/* Glow behind badge */}
            <Animated.View style={[s.glow, { backgroundColor: theme.glow }, glowStyle]} />

            {/* Animated ring */}
            <Svg width={RING_SIZE} height={RING_SIZE} style={s.ringSvg}>
              <Defs>
                <SvgGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={theme.colors[0]} />
                  <Stop offset="1" stopColor={theme.colors[1]} />
                </SvgGradient>
              </Defs>
              <Circle
                cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
                stroke="#F0F0F0" strokeWidth={RING_STROKE} fill="none"
              />
              <AnimatedCircle
                cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
                stroke="url(#ringGrad)" strokeWidth={RING_STROKE} fill="none"
                strokeLinecap="round"
                strokeDasharray={`${RING_CIRC}`}
                animatedProps={ringProps}
                transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
              />
            </Svg>

            {/* Level number badge */}
            <Animated.View style={[s.levelBadge, badgeStyle]}>
              <LinearGradient colors={theme.colors} style={s.levelGrad}>
                <Animated.Text style={s.levelNum}>{level}</Animated.Text>
              </LinearGradient>
            </Animated.View>
          </View>

          {/* Title */}
          <Animated.Text
            entering={rm ? undefined : FadeInDown.delay(600).duration(400)}
            style={s.title}
          >
            {title}
          </Animated.Text>

          <Animated.Text
            entering={rm ? undefined : FadeInDown.delay(700).duration(400)}
            style={s.sub}
          >
            {'You\'ve reached a new level!\nKeep saving to unlock more.'}
          </Animated.Text>

          {/* Stars row */}
          <Animated.View
            entering={rm ? undefined : FadeIn.delay(900).duration(400)}
            style={s.starsRow}
          >
            {Array.from({ length: Math.min(level, 7) }, (_, i) => (
              <Animated.Text
                key={i}
                entering={rm ? undefined : FadeIn.delay(900 + i * 100).duration(200)}
                style={s.star}
              >
                {'\u2B50'}
              </Animated.Text>
            ))}
          </Animated.View>

          {/* CTA */}
          <Animated.View
            entering={rm ? undefined : FadeInUp.delay(1000).duration(400)}
            style={{ width: '100%', marginTop: 8 }}
          >
            <Pressable onPress={onDismiss}>
              <LinearGradient colors={theme.colors} style={s.btn}>
                <Animated.Text style={s.btnTxt}>{'Awesome!'}</Animated.Text>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', alignItems: 'center', padding: 28 },
  card: { backgroundColor: '#FFF', borderRadius: 28, padding: 28, alignItems: 'center', width: '100%', maxWidth: 320 },

  labelPill: { backgroundColor: '#FEF3C7', paddingHorizontal: 16, paddingVertical: 4, borderRadius: 100, marginBottom: 8 },
  labelTxt: { color: '#D97706', fontSize: 12, fontWeight: '800', fontFamily: 'Nunito-ExtraBold', letterSpacing: 2 },

  badgeArea: { alignItems: 'center', justifyContent: 'center', marginVertical: 8, width: RING_SIZE, height: RING_SIZE },
  glow: { position: 'absolute', width: RING_SIZE + 40, height: RING_SIZE + 40, borderRadius: (RING_SIZE + 40) / 2 },
  ringSvg: { position: 'absolute' },
  levelBadge: { position: 'absolute' },
  levelGrad: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  levelNum: { color: '#FFF', fontSize: 28, fontWeight: '800', fontFamily: 'Nunito-ExtraBold' },

  title: { fontSize: 26, fontWeight: '800', color: '#0F1629', textAlign: 'center', fontFamily: 'Nunito-ExtraBold', marginTop: 8 },
  sub: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', fontFamily: 'Nunito-Regular', lineHeight: 20, marginTop: 4 },

  starsRow: { flexDirection: 'row', gap: 4, marginTop: 8 },
  star: { fontSize: 18 },

  btn: { paddingVertical: 14, borderRadius: 16, alignItems: 'center' },
  btnTxt: { color: '#FFF', fontWeight: '700', fontSize: 16, fontFamily: 'Nunito-Bold' },
});
