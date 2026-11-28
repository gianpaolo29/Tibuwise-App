import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeIn, useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Toast from 'react-native-toast-message';

import { CoinRow } from '@/components/coin-row';
import { MilestoneModal } from '@/components/milestone-modal';
import { ScreenContainer } from '@/components/screen-container';
import { BalanceSkeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useBalance } from '@/hooks/use-balance';
import { sweet } from '@/lib/alert';

const NB = 'Nunito-ExtraBold';
const NS = 'Nunito-SemiBold';

export default function HomeScreen() {
  const t = useTheme();
  const { data, loading, error } = useBalance();

  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion); }, []);
  useEffect(() => { if (!loading) SplashScreen.hideAsync(); }, [loading]);

  // Coin toast
  const lastCoinId = useRef<number | null>(null);
  useEffect(() => {
    if (data?.recent_coins?.length) {
      const newest = data.recent_coins[0];
      if (lastCoinId.current !== null && newest.id !== lastCoinId.current) {
        sweet.coinTap();
        Toast.show({ type: 'success', text1: `+₱${newest.denomination} saved!`, visibilityTime: 1500, topOffset: 60 });
      }
      lastCoinId.current = newest.id;
    }
  }, [data?.recent_coins]);

  // Milestones
  const [msVis, setMsVis] = useState(false);
  const [msVal, setMsVal] = useState(0);
  const shownMs = useRef(new Set<number>());
  const goal = data?.active_goal;
  const milestones = data?.milestones_hit ?? [];
  useEffect(() => {
    if (milestones.length > 0 && goal) {
      const h = Math.max(...milestones);
      if (!shownMs.current.has(h)) { shownMs.current.add(h); setMsVal(h); setMsVis(true); sweet.milestoneBuzz(); }
    }
  }, [milestones, goal]);

  // XP bar
  const xpW = useSharedValue(0);
  useEffect(() => {
    if (data?.level) xpW.value = withTiming(data.level.progress, { duration: reduceMotion ? 0 : 800 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.level, reduceMotion]);
  const xpStyle = useAnimatedStyle(() => ({ width: `${xpW.value}%` }));

  if (loading && !data) {
    return (<ThemedView style={s.flex}><SafeAreaView style={[s.flex, { padding: 20 }]} edges={['top']}><BalanceSkeleton /></SafeAreaView></ThemedView>);
  }

  if (error && !data) {
    return (
      <ThemedView style={s.center}>
        <SafeAreaView style={s.center}>
          <ThemedText style={{ fontSize: 56 }}>{'🫙'}</ThemedText>
          <ThemedText style={[s.errTitle, { fontFamily: NB }]}>{'TibuWise'}</ThemedText>
          <ThemedText themeColor="textSecondary" style={{ textAlign: 'center', paddingHorizontal: 40, lineHeight: 22 }}>
            {error === 'Not paired' ? 'Pair your jar to start saving!' : 'Could not connect to server.'}
          </ThemedText>
        </SafeAreaView>
      </ThemedView>
    );
  }

  const bal = data?.balance ?? 0;
  const lvl = data?.level;
  const strk = data?.streak;
  const todayAmt = data?.today_deposits ?? 0;
  const coins = data?.recent_coins ?? [];
  const pending = data?.pending_uploads ?? 0;
  const online = data?.is_online ?? true;

  const items: React.ReactNode[] = [];

  // Offline
  if (!online) {
    items.push(
      <Animated.View key="off" entering={FadeIn.duration(300)}>
        <View style={[s.offStrip, { backgroundColor: '#FFFBEB' }]}>
          <ThemedText style={{ fontSize: 16 }}>{'🫙'}</ThemedText>
          <ThemedText style={{ color: '#92400E', fontSize: 13, fontFamily: NS }}>
            {'Jar offline'}{pending > 0 ? ` · ${pending} coin${pending !== 1 ? 's' : ''} queued on device` : ''}
          </ThemedText>
        </View>
      </Animated.View>
    );
  }

  // Hero balance
  items.push(
    <Animated.View key="hero" entering={FadeIn.duration(400)}>
      <LinearGradient colors={['#141B34', '#1E2745', '#252F55']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.hero, Shadow.lg]}>
        <ThemedText style={[s.heroLbl, { fontFamily: NS }]}>{'TOTAL SAVINGS'}</ThemedText>
        <ThemedText style={[s.heroAmt, { fontFamily: NB }]}>{`₱${bal.toLocaleString()}`}</ThemedText>
        {todayAmt > 0 ? <ThemedText style={[s.heroToday, { fontFamily: NS }]}>{`+₱${todayAmt} today`}</ThemedText> : null}
        {strk && strk.current > 0 ? (
          <View style={s.heroStreak}>
            <ThemedText style={{ color: '#FBBF24', fontSize: 13, fontFamily: NS }}>{`🔥 ${strk.current}-day streak`}</ThemedText>
          </View>
        ) : null}
      </LinearGradient>
    </Animated.View>
  );

  // Level
  if (lvl) {
    items.push(
      <Animated.View key="lvl" entering={FadeInDown.delay(100).duration(400)}>
        <View style={[s.card, Shadow.sm]}>
          <View style={s.lvlRow}>
            <LinearGradient colors={['#5046E5', '#7B74F0']} style={s.lvlBadge}>
              <ThemedText style={[s.lvlNum, { fontFamily: NB }]}>{lvl.level}</ThemedText>
            </LinearGradient>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={s.lvlTitleRow}>
                <ThemedText style={{ fontFamily: NB, fontSize: 15, color: t.text }}>{lvl.title}</ThemedText>
                <ThemedText style={{ fontSize: 11, fontFamily: NS, color: t.textSecondary }}>
                  {`${lvl.xp_in_level}/${lvl.xp_for_next} XP`}
                </ThemedText>
              </View>
              <View style={[s.xpBg, { backgroundColor: t.backgroundSelected }]}>
                <Animated.View style={[s.xpFill, xpStyle]}>
                  <LinearGradient colors={['#5046E5', '#7B74F0']} style={s.xpGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
                </Animated.View>
              </View>
              {lvl.next_title ? <ThemedText style={{ fontSize: 11, color: t.textSecondary, fontFamily: NS }}>{`Next: ${lvl.next_title}`}</ThemedText> : null}
            </View>
          </View>
        </View>
      </Animated.View>
    );
  }

  // Streak at risk
  if (strk && strk.at_risk) {
    items.push(
      <Animated.View key="risk" entering={FadeInDown.delay(150).duration(400)}>
        <View style={[s.riskCard, { backgroundColor: '#FEF2F2' }]}>
          <ThemedText style={{ fontSize: 20 }}>{'⚠️'}</ThemedText>
          <View style={{ flex: 1 }}>
            <ThemedText style={{ fontFamily: NB, fontSize: 14, color: '#991B1B' }}>{'Streak at risk!'}</ThemedText>
            <ThemedText style={{ fontSize: 12, color: '#DC2626' }}>{'Drop a coin to keep your streak alive'}</ThemedText>
          </View>
          {strk.freeze_available ? (
            <View style={s.freezeBtn}><ThemedText style={{ fontSize: 12, fontFamily: NS, color: '#1D4ED8' }}>{'🧊 Freeze'}</ThemedText></View>
          ) : null}
        </View>
      </Animated.View>
    );
  }

  // Main Mission
  items.push(
    <Animated.View key="mission" entering={FadeInDown.delay(200).duration(400)}>
      {goal ? (
        <Pressable onPress={() => router.push('/action')}>
          <View style={[s.card, Shadow.sm]}>
            <View style={s.msLabel}>
              <View style={[s.msDot, { backgroundColor: t.accent }]} />
              <ThemedText style={{ color: t.accent, fontSize: 11, fontFamily: NB, letterSpacing: 0.8 }}>{'MAIN MISSION'}</ThemedText>
            </View>
            <ThemedText style={{ fontFamily: NB, fontSize: 18, color: t.text, marginTop: 4 }}>{goal.goal.name}</ThemedText>
            <ThemedText style={{ fontSize: 13, color: t.textSecondary, fontFamily: NS }}>
              {`₱${goal.current_amount.toLocaleString()} / ₱${goal.goal.target_amount.toLocaleString()}`}
            </ThemedText>
            <View style={[s.progBg, { backgroundColor: t.backgroundSelected }]}>
              <LinearGradient colors={['#5046E5', '#7B74F0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={[s.progFill, { width: `${Math.min(100, goal.progress_percent)}%` }]} />
            </View>
            <View style={s.msFoot}>
              <ThemedText style={{ fontSize: 12, color: t.textSecondary, fontFamily: NS }}>{`₱${goal.remaining.toLocaleString()} to go`}</ThemedText>
              <ThemedText style={{ fontSize: 12, color: t.accent, fontFamily: NS }}>
                {goal.projected_finish_date
                  ? `~${Math.max(1, Math.ceil((new Date(goal.projected_finish_date).getTime() - Date.now()) / 86400000))} days`
                  : 'Keep saving'}
              </ThemedText>
            </View>
          </View>
        </Pressable>
      ) : (
        <Pressable onPress={() => router.push('/action')}>
          <LinearGradient colors={['#EDEAFD', '#E0DCFC']} style={[s.ctaCard, Shadow.sm]}>
            <ThemedText style={{ fontSize: 32 }}>{'🎯'}</ThemedText>
            <View style={{ flex: 1 }}>
              <ThemedText style={{ color: t.accent, fontFamily: NB, fontSize: 16 }}>{'Start a mission'}</ThemedText>
              <ThemedText style={{ color: t.accentSoft, fontSize: 13, fontFamily: NS }}>{'Give your coins a purpose'}</ThemedText>
            </View>
            <Feather name="arrow-right" size={20} color={t.accent} />
          </LinearGradient>
        </Pressable>
      )}
    </Animated.View>
  );

  // Recent coins
  items.push(
    <Animated.View key="coins" entering={FadeInDown.delay(300).duration(400)}>
      <View style={s.secHead}>
        <ThemedText style={{ fontFamily: NB, fontSize: 16, color: t.text }}>{'Recent coins'}</ThemedText>
        <Pressable onPress={() => router.push('/history')}>
          <ThemedText style={{ color: t.accent, fontSize: 13, fontFamily: NS }}>{'See all'}</ThemedText>
        </Pressable>
      </View>
      <View style={[s.card, Shadow.sm]}>
        {coins.length > 0 ? (
          coins.slice(0, 5).map((c, i) => (
            <View key={c.id}>
              {i > 0 ? <View style={[s.div, { backgroundColor: t.border }]} /> : null}
              <CoinRow denomination={c.denomination} depositedAt={c.deposited_at} />
            </View>
          ))
        ) : (
          <View style={s.empty}>
            <ThemedText style={{ fontSize: 40 }}>{'🫙'}</ThemedText>
            <ThemedText style={{ color: t.textSecondary, fontFamily: NS, fontSize: 14 }}>{'Drop a coin to begin!'}</ThemedText>
            <ThemedText style={{ color: t.textSecondary, fontSize: 12 }}>{'Your savings will appear here'}</ThemedText>
          </View>
        )}
      </View>
    </Animated.View>
  );

  return (
    <View style={s.flex}>
      {goal ? (
        <MilestoneModal visible={msVis} milestone={msVal} goalName={goal.goal.name}
          currentAmount={goal.current_amount} targetAmount={goal.goal.target_amount}
          onDismiss={() => setMsVis(false)} />
      ) : null}
      <ScreenContainer>{items}</ScreenContainer>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  errTitle: { fontSize: 32, color: '#141B34', marginTop: 4 },

  offStrip: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: Radius.md },

  hero: { borderRadius: Radius.xl, padding: 28, alignItems: 'center', gap: 2 },
  heroLbl: { color: 'rgba(255,255,255,0.35)', fontSize: 11, letterSpacing: 1.5 },
  heroAmt: { fontSize: 52, color: '#FFFFFF', lineHeight: 60, fontVariant: ['tabular-nums'] },
  heroToday: { color: '#10B981', fontSize: 14, marginTop: 2 },
  heroStreak: { backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: Radius.pill, marginTop: 8 },

  card: { backgroundColor: '#FFFFFF', borderRadius: Radius.lg, padding: 16 },

  lvlRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lvlBadge: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  lvlNum: { color: '#FFF', fontSize: 17 },
  lvlTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  xpBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  xpFill: { height: '100%', borderRadius: 4, overflow: 'hidden' },
  xpGrad: { flex: 1 },

  riskCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: Radius.md },
  freezeBtn: { backgroundColor: '#DBEAFE', paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.sm },

  msLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  msDot: { width: 6, height: 6, borderRadius: 3 },
  progBg: { height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 8 },
  progFill: { height: '100%', borderRadius: 5 },
  msFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },

  ctaCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20, borderRadius: Radius.lg },

  secHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  div: { height: 1 },
  empty: { paddingVertical: 32, alignItems: 'center', gap: 6 },
});
