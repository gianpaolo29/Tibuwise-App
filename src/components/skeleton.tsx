import { useEffect } from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Radius } from '@/constants/theme';

type Props = { width: number | `${number}%`; height: number; radius?: number; style?: ViewStyle };

export function Skeleton({ width, height, radius = 10, style }: Props) {
  const opacity = useSharedValue(0.3);
  useEffect(() => { opacity.value = withRepeat(withTiming(0.6, { duration: 900 }), -1, true); }, [opacity]);
  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: '#E4E8F4' }, animStyle, style]} />
  );
}

export function BalanceSkeleton() {
  return (
    <LinearGradient colors={['#141B34', '#1E2745', '#252F55']} style={sk.card}>
      <Skeleton width={100} height={12} radius={6} style={{ backgroundColor: 'rgba(255,255,255,0.08)' }} />
      <Skeleton width={200} height={44} radius={10} style={{ backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 8 }} />
      <Skeleton width={120} height={12} radius={6} style={{ backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 12 }} />
    </LinearGradient>
  );
}

const sk = StyleSheet.create({
  card: { borderRadius: Radius.xl, padding: 28, gap: 4 },
});
