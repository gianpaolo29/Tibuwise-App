import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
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
  useEffect(() => { opacity.value = withRepeat(withTiming(0.7, { duration: 900 }), -1, true); }, [opacity]);
  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: '#E4E8F4' }, animStyle, style]} />
  );
}

// ── Home screen skeleton ──
export function HomeSkeleton({ paddingTop }: { paddingTop: number }) {
  return (
    <View style={sk.flex}>
      {/* Header */}
      <LinearGradient colors={['#208AEF', '#1565C0', '#0D47A1']} style={[sk.header, { paddingTop }]}>
        <View style={sk.headerTop}>
          <View style={{ flex: 1, gap: 6 }}>
            <Skeleton width={100} height={12} radius={6} style={sk.light} />
            <Skeleton width={140} height={18} radius={8} style={sk.light} />
          </View>
          <Skeleton width={70} height={28} radius={14} style={sk.light} />
        </View>
        <View style={sk.balRow}>
          <View style={{ flex: 1, gap: 6 }}>
            <Skeleton width={80} height={10} radius={5} style={sk.light} />
            <Skeleton width={180} height={34} radius={10} style={sk.light} />
            <Skeleton width={100} height={12} radius={6} style={sk.light} />
          </View>
          <Skeleton width={96} height={96} radius={48} style={sk.light} />
        </View>
      </LinearGradient>

      {/* Stats card */}
      <View style={sk.statsCard}>
        <View style={sk.statsRow}>
          <View style={sk.statItem}><Skeleton width={80} height={16} /><Skeleton width={60} height={10} /></View>
          <View style={sk.statDiv} />
          <View style={sk.statItem}><Skeleton width={30} height={16} /><Skeleton width={60} height={10} /></View>
          <View style={sk.statDiv} />
          <View style={sk.statItem}><Skeleton width={20} height={16} /><Skeleton width={60} height={10} /></View>
        </View>
      </View>

      {/* Quick actions */}
      <View style={sk.body}>
        <View style={sk.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 8 }}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={{ alignItems: 'center', gap: 6 }}>
                <Skeleton width={40} height={40} radius={20} />
                <Skeleton width={40} height={8} radius={4} />
              </View>
            ))}
          </View>
        </View>

        {/* Level card */}
        <View style={sk.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Skeleton width={40} height={40} radius={20} />
            <View style={{ flex: 1, gap: 6 }}>
              <Skeleton width={120} height={14} />
              <Skeleton width={'100%'} height={8} radius={4} />
            </View>
          </View>
        </View>

        {/* Transactions */}
        <View style={{ gap: 6 }}>
          <Skeleton width={130} height={14} />
          <View style={sk.card}>
            {[1, 2, 3, 4].map((i) => (
              <View key={i} style={sk.txRow}>
                <Skeleton width={32} height={32} radius={16} />
                <View style={{ flex: 1, gap: 4, marginLeft: 10 }}>
                  <Skeleton width={60} height={12} />
                  <Skeleton width={40} height={10} />
                </View>
                <Skeleton width={50} height={12} />
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

// ── Profile screen skeleton ──
export function ProfileSkeleton({ paddingTop }: { paddingTop: number }) {
  return (
    <View style={sk.flex}>
      <LinearGradient colors={['#208AEF', '#1565C0', '#0D47A1']} style={[sk.profileHeader, { paddingTop }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Skeleton width={52} height={52} radius={26} style={sk.light} />
          <View style={{ flex: 1, gap: 6 }}>
            <Skeleton width={120} height={16} radius={8} style={sk.light} />
            <Skeleton width={80} height={12} radius={6} style={sk.light} />
          </View>
          <Skeleton width={32} height={32} radius={16} style={sk.light} />
        </View>
        <View style={sk.profileStats}>
          <View style={sk.statItem}><Skeleton width={70} height={14} style={sk.light} /><Skeleton width={40} height={10} style={sk.light} /></View>
          <View style={[sk.statDiv, { backgroundColor: 'rgba(255,255,255,0.1)' }]} />
          <View style={sk.statItem}><Skeleton width={40} height={14} style={sk.light} /><Skeleton width={40} height={10} style={sk.light} /></View>
          <View style={[sk.statDiv, { backgroundColor: 'rgba(255,255,255,0.1)' }]} />
          <View style={sk.statItem}><Skeleton width={20} height={14} style={sk.light} /><Skeleton width={40} height={10} style={sk.light} /></View>
        </View>
      </LinearGradient>
      <View style={sk.body}>
        <Skeleton width={'100%'} height={48} radius={Radius.lg} />
        <Skeleton width={60} height={14} style={{ marginTop: 8 }} />
        <Skeleton width={'100%'} height={120} radius={Radius.lg} />
        <Skeleton width={60} height={14} style={{ marginTop: 8 }} />
        <Skeleton width={'100%'} height={90} radius={Radius.lg} />
      </View>
    </View>
  );
}

// ── History screen skeleton ──
export function HistorySkeleton({ paddingTop }: { paddingTop: number }) {
  return (
    <View style={sk.flex}>
      <View style={[sk.historyHeader, { paddingTop }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Skeleton width={20} height={20} radius={4} />
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Skeleton width={130} height={14} />
            <Skeleton width={70} height={10} />
          </View>
          <View style={{ width: 20 }} />
        </View>
        <Skeleton width={'100%'} height={36} radius={10} style={{ marginTop: 12 }} />
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
          <Skeleton width={60} height={30} radius={8} />
          <Skeleton width={80} height={30} radius={8} />
          <Skeleton width={80} height={30} radius={8} />
        </View>
      </View>
      <View style={{ padding: 16, gap: 4 }}>
        <Skeleton width={50} height={12} style={{ marginBottom: 8 }} />
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <View key={i} style={sk.txRow}>
            <Skeleton width={32} height={32} radius={16} />
            <View style={{ flex: 1, gap: 4, marginLeft: 10 }}>
              <Skeleton width={60} height={12} />
              <Skeleton width={40} height={10} />
            </View>
            <Skeleton width={50} height={12} />
          </View>
        ))}
      </View>
    </View>
  );
}

// ── Legacy export ──
export function BalanceSkeleton() {
  return (
    <LinearGradient colors={['#208AEF', '#1565C0', '#0D47A1']} style={sk.legacyCard}>
      <Skeleton width={100} height={12} radius={6} style={sk.light} />
      <Skeleton width={200} height={44} radius={10} style={{ ...sk.light, marginTop: 8 }} />
      <Skeleton width={120} height={12} radius={6} style={{ ...sk.light, marginTop: 12 }} />
    </LinearGradient>
  );
}

const sk = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#F0F2F9' },
  light: { backgroundColor: 'rgba(255,255,255,0.1)' },

  // Home
  header: { paddingHorizontal: 20, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  balRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statsCard: { marginHorizontal: 16, marginTop: -20, backgroundColor: '#FFF', borderRadius: Radius.lg, padding: 16 },
  statsRow: { flexDirection: 'row', alignItems: 'center' },
  statItem: { flex: 1, alignItems: 'center', gap: 6 },
  statDiv: { width: 1, height: 28, backgroundColor: '#E4E8F4', marginHorizontal: 4 },
  body: { padding: 16, gap: 12 },
  card: { backgroundColor: '#FFF', borderRadius: Radius.lg, padding: 14 },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },

  // Profile
  profileHeader: { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  profileStats: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 14, marginTop: 16, paddingVertical: 12, paddingHorizontal: 8 },

  // History
  historyHeader: { backgroundColor: '#FFF', paddingHorizontal: 16, paddingBottom: 12 },

  // Legacy
  legacyCard: { borderRadius: Radius.xl, padding: 28, gap: 4 },
});
