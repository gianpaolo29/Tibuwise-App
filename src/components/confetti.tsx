import { useEffect } from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const COLORS = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE'];
const PARTICLE_COUNT = 40;

type Particle = {
  id: number;
  color: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  rotation: number;
  size: number;
  delay: number;
  shape: 'rect' | 'circle';
};

function generateParticles(): Particle[] {
  return Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
    id: i,
    color: COLORS[i % COLORS.length],
    startX: SCREEN_W / 2 + (Math.random() - 0.5) * 60,
    startY: SCREEN_H * 0.35,
    endX: Math.random() * SCREEN_W,
    endY: SCREEN_H * 0.1 + Math.random() * SCREEN_H * 0.7,
    rotation: Math.random() * 720 - 360,
    size: 6 + Math.random() * 6,
    delay: Math.random() * 400,
    shape: Math.random() > 0.5 ? 'rect' : 'circle',
  }));
}

function ConfettiPiece({ particle }: { particle: Particle }) {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(particle.delay, withSequence(
      withTiming(1, { duration: 100 }),
      withDelay(800, withTiming(0, { duration: 600 })),
    ));
    progress.value = withDelay(particle.delay,
      withTiming(1, { duration: 1200, easing: Easing.out(Easing.cubic) }),
    );
  }, [opacity, progress, particle.delay]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const x = particle.startX + (particle.endX - particle.startX) * p;
    const y = particle.startY + (particle.endY - particle.startY) * p + p * p * 200; // gravity
    return {
      position: 'absolute',
      left: x,
      top: y,
      width: particle.size,
      height: particle.shape === 'rect' ? particle.size * 1.6 : particle.size,
      borderRadius: particle.shape === 'circle' ? particle.size / 2 : 2,
      backgroundColor: particle.color,
      opacity: opacity.value,
      transform: [{ rotate: `${particle.rotation * p}deg` }, { scale: 1 - p * 0.3 }],
    };
  });

  return <Animated.View style={style} />;
}

type Props = {
  visible: boolean;
  onComplete?: () => void;
};

export function Confetti({ visible, onComplete }: Props) {
  const particles = generateParticles();

  useEffect(() => {
    if (visible && onComplete) {
      const t = setTimeout(() => onComplete(), 1600);
      return () => clearTimeout(t);
    }
  }, [visible, onComplete]);

  if (!visible) return null;

  return (
    <>
      {particles.map((p) => (
        <ConfettiPiece key={p.id} particle={p} />
      ))}
    </>
  );
}
