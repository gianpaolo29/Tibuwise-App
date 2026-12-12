import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, {
  FadeInDown,
  FadeIn,
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  useDerivedValue,
  withTiming,
  withSpring,
  withSequence,
  withDelay,
  Easing,
  ZoomIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import Svg, { Circle } from 'react-native-svg';
import { CoinRow } from '@/components/coin-row';
import { MilestoneModal } from '@/components/milestone-modal';
import { LevelUpModal } from '@/components/level-up-modal';
import { HomeSkeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BOTTOM_BAR_HEIGHT } from '@/components/custom-tab-bar';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useBalance } from '@/hooks/use-balance';
import { api } from '@/lib/api';
import { sweet } from '@/lib/alert';
import { markGoalReached } from '@/hooks/use-goals';
import { notifyGoalChanged } from '@/lib/goal-state';
import { getUserName, setUserName, setFullName as storeFullName, getAvatarUrl } from '@/lib/storage';
import { onProfileChange } from '@/lib/auth-state';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const NB = 'Nunito-ExtraBold';
const NB2 = 'Nunito-Bold';
const NS = 'Nunito-SemiBold';
const NR = 'Nunito-Regular';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 18) return 'Good Afternoon';
  return 'Good Evening';
}

// ── Circular progress ring ──
const RING_SIZE = 96;
const RING_STROKE = 7;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function GoalRing({ percent, label }: { percent: number; label: string }) {
  const clamped = Math.min(100, Math.max(0, percent));
  const progress = useSharedValue(0);
  const displayPct = useSharedValue(0);
  const ringScale = useSharedValue(1);

  useEffect(() => {
    progress.value = withTiming(clamped / 100, { duration: 1000, easing: Easing.out(Easing.cubic) });
    displayPct.value = withTiming(clamped, { duration: 1000, easing: Easing.out(Easing.cubic) });
    // Bounce when value changes (skip initial mount if 0)
    if (clamped > 0) {
      ringScale.value = withSequence(
        withTiming(1.08, { duration: 200 }),
        withSpring(1, { damping: 10, stiffness: 180 }),
      );
    }
  }, [clamped, progress, displayPct, ringScale]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE - progress.value * RING_CIRCUMFERENCE,
  }));

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
  }));

  const displayValue = useDerivedValue(() => Math.round(displayPct.value));

  return (
    <Animated.View style={[ring.wrap, scaleStyle]}>
      <Svg width={RING_SIZE} height={RING_SIZE}>
        {/* Background track */}
        <Circle
          cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_RADIUS}
          stroke="rgba(255,255,255,0.15)" strokeWidth={RING_STROKE} fill="none"
        />
        {/* Animated progress arc */}
        <AnimatedCircle
          cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_RADIUS}
          stroke="#FFFFFF" strokeWidth={RING_STROKE} fill="none"
          strokeLinecap="round"
          strokeDasharray={`${RING_CIRCUMFERENCE}`}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
        />
      </Svg>
      <View style={ring.inner}>
        <ReanimatedPct value={displayValue} />
        <ThemedText style={ring.lbl}>{label}</ThemedText>
      </View>
    </Animated.View>
  );
}

// Animated percentage text that updates smoothly
function ReanimatedPct({ value }: { value: { value: number } }) {
  const animStyle = useAnimatedStyle(() => ({ opacity: 1 }));
  // We can't directly animate text content with reanimated on RN,
  // so we use a workaround with state
  const [display, setDisplay] = useState(0);
  const prevVal = useRef(0);

  useEffect(() => {
    // Poll the shared value to update text
    let frame: number;
    const update = () => {
      const v = Math.round(value.value);
      if (v !== prevVal.current) {
        prevVal.current = v;
        setDisplay(v);
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <Animated.View style={animStyle}>
      <ThemedText style={ring.pct}>{`${display}%`}</ThemedText>
    </Animated.View>
  );
}

const ring = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  inner: { position: 'absolute', alignItems: 'center' },
  pct: { color: '#FFFFFF', fontSize: 18, fontFamily: NB, fontVariant: ['tabular-nums'] },
  lbl: { color: 'rgba(255,255,255,0.6)', fontSize: 9, fontFamily: NS },
});

// ── Quick action circle ──
function QuickAction({ icon, label, onPress, color = '#5046E5' }: { icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable style={qa.wrap} onPress={onPress}>
      <View style={[qa.circle, { backgroundColor: color + '14' }]}>
        <Feather name={icon} size={18} color={color} />
      </View>
      <ThemedText style={qa.label}>{label}</ThemedText>
    </Pressable>
  );
}

const qa = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4, flex: 1 },
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 10, fontFamily: NS, color: '#6E7491' },
});

export default function HomeScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { data, loading, error } = useBalance();

  // Splash is managed by _layout.tsx — no need to hide here

  // ── Coin drop animation ──
  const coinScale = useSharedValue(1);
  const coinGlow = useSharedValue(0);
  const lastCoinId = useRef<number | null>(null);

  useEffect(() => {
    if (data?.recent_coins?.length) {
      const newest = data.recent_coins[0];
      if (lastCoinId.current !== null && newest.id !== lastCoinId.current) {
        coinScale.value = withSequence(
          withTiming(1.03, { duration: 150 }),
          withSpring(1, { damping: 8, stiffness: 200 }),
        );
        coinGlow.value = withSequence(
          withTiming(1, { duration: 200 }),
          withDelay(600, withTiming(0, { duration: 400 })),
        );
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      lastCoinId.current = newest.id;
    }
  }, [data?.recent_coins, coinScale, coinGlow]);

  const heroAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: coinScale.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: coinGlow.value * 0.25,
  }));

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

  // When milestone modal is dismissed — mark goal completed if it was the 100% modal
  const handleMilestoneDismiss = useCallback(() => {
    setMsVis(false);
    if (msVal >= 100 && goal) {
      markGoalReached(goal.goal.id)
        .then(() => { notifyGoalChanged(); })
        .catch(() => {});
    }
  }, [msVal, goal]);

  // Level-up detection
  const [lvlUpVis, setLvlUpVis] = useState(false);
  const [lvlUpLevel, setLvlUpLevel] = useState(0);
  const [lvlUpTitle, setLvlUpTitle] = useState('');
  const prevLevel = useRef<number | null>(null);

  useEffect(() => {
    if (data?.level) {
      const cur = data.level.level;
      if (prevLevel.current !== null && cur > prevLevel.current) {
        // Delay slightly so it doesn't clash with milestone modal
        const id = setTimeout(() => {
          setLvlUpLevel(cur);
          setLvlUpTitle(data.level.title);
          setLvlUpVis(true);
        }, msVis ? 2000 : 300);
        prevLevel.current = cur;
        return () => clearTimeout(id);
      }
      prevLevel.current = cur;
    }
  }, [data?.level, msVis]);

  // Name + avatar
  const [nameModal, setNameModal] = useState(false);
  const [jarName, setJarName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [deviceName, setDeviceName] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const nameChecked = useRef(false);
  const nameValid = jarName.trim().length >= 2 && jarName.trim().length <= 7;

  const refreshProfile = useCallback(() => {
    getUserName().then((n) => { if (n) setDeviceName(n); });
    getAvatarUrl().then((url) => { if (url) setAvatarUri(url); });
  }, []);

  useEffect(() => {
    refreshProfile();
    const unsub = onProfileChange(refreshProfile);
    return unsub;
  }, [refreshProfile]);

  useEffect(() => {
    if (nameChecked.current) return;
    nameChecked.current = true;
    api.get<{ name: string; full_name?: string | null; avatar_url?: string | null }>('/v1/app/device').then((d) => {
      if (d.name === 'My TibuWise') {
        setNameModal(true);
      } else {
        // Use first name from full_name if available
        const firstName = d.full_name ? d.full_name.split(' ')[0] : d.name;
        setDeviceName(firstName);
        setUserName(firstName);
        if (d.full_name) storeFullName(d.full_name);
        if (d.avatar_url) setAvatarUri(d.avatar_url);
      }
    }).catch(() => {
      getUserName().then((n) => { if (!n) setNameModal(true); });
    });
  }, []);

  const handleSaveName = useCallback(async () => {
    if (!nameValid) return;
    setSavingName(true);
    try {
      await api.put('/v1/app/device', { name: jarName.trim() });
      setDeviceName(jarName.trim());
      await setUserName(jarName.trim());
      sweet.successModal('Welcome!', `"${jarName.trim()} TibuWise" is ready.`);
    } catch {
      sweet.errorModal('Error', 'Could not save name.');
    }
    setSavingName(false);
    setNameModal(false);
  }, [jarName, nameValid]);

  if (loading && !data) {
    return <HomeSkeleton paddingTop={insets.top + 10} />;
  }

  if (error && !data) {
    return (
      <ThemedView style={s.center}>
        <SafeAreaView style={s.center}>
          <ThemedText style={{ fontSize: 56 }}>{'\uD83E\uDED9'}</ThemedText>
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
  const todayCount = data?.today_coins ?? 0;
  const monthAmt = data?.month_deposits ?? 0;
  const coins = data?.recent_coins ?? [];
  const pending = data?.pending_uploads ?? 0;
  const online = data?.is_online ?? true;
  const bottomPadding = BOTTOM_BAR_HEIGHT + insets.bottom + 4;

  return (
    <View style={s.flex}>
      {goal ? (
        <MilestoneModal visible={msVis} milestone={msVal} goalName={goal.goal.name}
          currentAmount={goal.current_amount} targetAmount={goal.goal.target_amount}
          onDismiss={handleMilestoneDismiss} />
      ) : null}

      <LevelUpModal visible={lvlUpVis} level={lvlUpLevel} title={lvlUpTitle}
        onDismiss={() => setLvlUpVis(false)} />

      <Modal visible={nameModal} transparent animationType="slide" onRequestClose={() => {}}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.flex}>
          <View style={s.sheetOverlay}>
            <View style={{ flex: 1 }} />
            <View style={s.sheetCard}>
              <View style={s.sheetHandle} />
              <ThemedText style={{ fontSize: 36, textAlign: 'center' }}>{'\uD83E\uDED9'}</ThemedText>
              <ThemedText style={{ fontFamily: NB, fontSize: 18, color: t.text, textAlign: 'center', marginTop: 4 }}>
                Name your jar
              </ThemedText>
              <ThemedText style={{ fontSize: 12, color: '#9CA3AF', textAlign: 'center', lineHeight: 18, fontFamily: NR }}>
                {'This shows on the jar\'s LCD screen\nas "Name TibuWise"'}
              </ThemedText>
              <TextInput
                style={[s.nameInput, { color: t.text, backgroundColor: '#F3F4F6', borderColor: nameValid ? '#208AEF' : jarName.trim().length > 0 ? '#EF4444' : '#E5E7EB' }]}
                value={jarName}
                onChangeText={setJarName}
                placeholder="e.g. Gian"
                placeholderTextColor="#9CA3AF"
                maxLength={7}
                autoFocus
              />
              <ThemedText style={{ fontSize: 10, color: '#9CA3AF', textAlign: 'center', fontFamily: NR }}>
                {jarName.trim().length}/7 characters (min 2)
              </ThemedText>
              <Pressable onPress={handleSaveName} disabled={!nameValid || savingName}
                style={[s.nameBtn, { backgroundColor: nameValid ? '#208AEF' : '#E5E7EB' }]}>
                <ThemedText style={{ color: nameValid ? '#FFF' : '#9CA3AF', fontFamily: NS, fontSize: 15 }}>
                  {savingName ? 'Saving\u2026' : 'Save'}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ScrollView
        style={s.flex}
        contentContainerStyle={{ paddingBottom: bottomPadding }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Blue gradient header ── */}
        <Animated.View entering={FadeIn.duration(500)} style={heroAnimStyle}>
          <LinearGradient
            colors={['#208AEF', '#1565C0', '#0D47A1']}
            style={[s.headerGrad, { paddingTop: insets.top + 10 }]}
          >
            {/* Glow overlay on coin drop */}
            <Animated.View style={[s.headerGlow, glowStyle]} />

            {/* Top row: avatar + greeting + status */}
            <View style={s.headerTop}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={s.headerAvatar} />
              ) : null}
              <View style={{ flex: 1 }}>
                <ThemedText style={s.headerGreet}>{getGreeting()}</ThemedText>
                <ThemedText style={s.headerName}>{deviceName || 'TibuWise'}</ThemedText>
              </View>
              <View style={[s.statusPill, { backgroundColor: online ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)' }]}>
                <View style={[s.statusDot, { backgroundColor: online ? '#10B981' : '#F59E0B' }]} />
                <ThemedText style={[s.statusTxt, { color: online ? '#A7F3D0' : '#FDE68A' }]}>
                  {online ? 'Online' : 'Offline'}
                </ThemedText>
              </View>
            </View>

            {/* Offline pending strip */}
            {!online && pending > 0 ? (
              <View style={s.pendingStrip}>
                <Feather name="wifi-off" size={12} color="#FDE68A" />
                <ThemedText style={s.pendingTxt}>
                  {`${pending} coin${pending !== 1 ? 's' : ''} queued on device`}
                </ThemedText>
              </View>
            ) : null}

            {/* Balance + Goal ring row */}
            <View style={s.balanceRow}>
              <View style={s.balanceCol}>
                <ThemedText style={s.balLabel}>{'Total Savings'}</ThemedText>
                <ThemedText style={s.balAmount}>{`\u20B1 ${bal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</ThemedText>
                {todayAmt > 0 ? (
                  <ThemedText style={s.balToday}>{`+\u20B1 ${todayAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} today`}</ThemedText>
                ) : null}
              </View>
              {goal ? (
                <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/action'); }}>
                  <GoalRing percent={goal.progress_percent} label="Goal" />
                </Pressable>
              ) : (
                <GoalRing percent={0} label="No goal" />
              )}
            </View>

            {/* Goal info line */}
            {goal ? (
              <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/action'); }}>
                <View style={s.goalInfo}>
                  <ThemedText style={s.goalName} numberOfLines={1}>{goal.goal.name}</ThemedText>
                  <ThemedText style={s.goalAmounts}>
                    {`\u20B1 ${goal.current_amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / \u20B1 ${goal.goal.target_amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  </ThemedText>
                </View>
              </Pressable>
            ) : null}
          </LinearGradient>
        </Animated.View>

        {/* ── Stats summary card (overlapping header) ── */}
        <Animated.View entering={FadeInDown.delay(80).duration(400)}>
          <View style={[s.actionsCard, Shadow.sm]}>
            <View style={s.statsGrid}>
              <View style={s.statItem}>
                <ThemedText style={[s.statVal, { color: '#208AEF' }]}>{`\u20B1 ${monthAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</ThemedText>
                <ThemedText style={s.statLbl}>{'This Month'}</ThemedText>
              </View>
              <View style={[s.statDivider, { backgroundColor: t.border }]} />
              <View style={s.statItem}>
                <ThemedText style={[s.statVal, { color: '#F59E0B' }]}>{todayCount.toString()}</ThemedText>
                <ThemedText style={s.statLbl}>{'Coins Today'}</ThemedText>
              </View>
              <View style={[s.statDivider, { backgroundColor: t.border }]} />
              <View style={s.statItem}>
                <ThemedText style={[s.statVal, { color: '#EF4444' }]}>{strk ? strk.current.toString() : '0'}</ThemedText>
                <ThemedText style={s.statLbl}>{'Day Streak'}</ThemedText>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* ── Body content ── */}
        <View style={s.body}>
          {/* Quick actions row */}
          <Animated.View entering={FadeInDown.delay(120).duration(400)}>
            <View style={[s.card, Shadow.sm, { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10 }]}>
              <QuickAction icon="target" label="Mission" color="#5046E5" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/action'); }} />
              <QuickAction icon="trending-up" label={lvl ? `Lv.${lvl.level}` : 'Level'} color="#F59E0B" onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)} />
              <QuickAction icon="zap" label={strk && strk.current > 0 ? `${strk.current} day` : 'Streak'} color="#EF4444" onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)} />
            </View>
          </Animated.View>

          {/* Streak at risk */}
          {strk && strk.at_risk ? (
            <Animated.View entering={ZoomIn.delay(100).duration(300)}>
              <Pressable onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)}>
                <View style={[s.riskCard, Shadow.sm]}>
                  <View style={s.riskIcon}>
                    <ThemedText style={{ fontSize: 18 }}>{'\u26A0\uFE0F'}</ThemedText>
                  </View>
                  <View style={{ flex: 1 }}>
                    <ThemedText style={{ fontFamily: NB2, fontSize: 14, color: '#991B1B' }}>{'Streak at risk!'}</ThemedText>
                    <ThemedText style={{ fontSize: 12, color: '#B91C1C', fontFamily: NR }}>{'Drop a coin to keep it alive'}</ThemedText>
                  </View>
                  {strk.freeze_available ? (
                    <Pressable style={s.freezeBtn} onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}>
                      <ThemedText style={{ fontSize: 12, fontFamily: NB2, color: '#1D4ED8' }}>{'\uD83E\uDDCA Freeze'}</ThemedText>
                    </Pressable>
                  ) : null}
                </View>
              </Pressable>
            </Animated.View>
          ) : null}

          {/* Level progress */}
          {lvl ? (
            <Animated.View entering={FadeInDown.delay(160).duration(400)}>
              <View style={[s.card, Shadow.sm]}>
                <View style={s.lvlRow}>
                  <View style={s.lvlBadge}>
                    <ThemedText style={s.lvlNum}>{lvl.level}</ThemedText>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={s.lvlTitleRow}>
                      <ThemedText style={{ fontFamily: NB2, fontSize: 14, color: t.text }}>{lvl.title}</ThemedText>
                      <ThemedText style={{ fontSize: 11, fontFamily: NS, color: t.textSecondary }}>
                        {`${lvl.xp_in_level} / ${lvl.xp_for_next} XP`}
                      </ThemedText>
                    </View>
                    <View style={[s.xpBg, { backgroundColor: t.backgroundSelected }]}>
                      <View style={[s.xpFill, { width: `${lvl.progress}%` }]}>
                        <LinearGradient colors={['#208AEF', '#1565C0']} style={{ flex: 1 }} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
                      </View>
                    </View>
                    {lvl.next_title ? (
                      <ThemedText style={{ fontSize: 11, color: t.textSecondary, fontFamily: NS }}>{`Next: ${lvl.next_title}`}</ThemedText>
                    ) : null}
                  </View>
                </View>
              </View>
            </Animated.View>
          ) : null}

          {/* Recent transactions */}
          <Animated.View entering={FadeInDown.delay(200).duration(400)}>
            <View style={s.secHead}>
              <ThemedText style={{ fontFamily: NS, fontSize: 15, color: t.text }}>{'Recent Transactions'}</ThemedText>
              {coins.length > 0 ? (
                <Pressable onPress={() => router.push('/history')} hitSlop={10}>
                  <ThemedText style={{ color: '#208AEF', fontSize: 12, fontFamily: NS }}>{'See all'}</ThemedText>
                </Pressable>
              ) : null}
            </View>
            <View style={[s.txCard, Shadow.sm]}>
              {coins.length > 0 ? (
                coins.slice(0, 5).map((c, i) => (
                  <View key={c.id}>
                    {i > 0 ? <View style={s.div} /> : null}
                    <CoinRow denomination={c.denomination} depositedAt={c.deposited_at} />
                  </View>
                ))
              ) : (
                <View style={s.empty}>
                  <ThemedText style={{ fontSize: 40 }}>{'\uD83E\uDED9'}</ThemedText>
                  <ThemedText style={{ color: t.text, fontFamily: NS, fontSize: 14, marginTop: 4 }}>{'Your jar is empty'}</ThemedText>
                  <ThemedText style={{ color: t.textSecondary, fontFamily: NR, fontSize: 12 }}>{'Drop a coin to start saving!'}</ThemedText>
                </View>
              )}
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  errTitle: { fontSize: 32, color: '#141B34', marginTop: 4 },

  // ── Header ──
  headerGrad: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerGlow: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: '#10B981',
    borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
  },
  headerTop: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 10, gap: 10,
  },
  headerAvatar: {
    width: 38, height: 38, borderRadius: 19,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)',
  },
  headerGreet: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontFamily: NS },
  headerName: { color: '#FFFFFF', fontSize: 18, fontFamily: NB, marginTop: 1 },
  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusTxt: { fontSize: 11, fontFamily: NS },

  pendingStrip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(245,158,11,0.15)', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6, marginBottom: 8,
  },
  pendingTxt: { color: '#FDE68A', fontSize: 11, fontFamily: NS },

  balanceRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  balanceCol: { flex: 1 },
  balLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontFamily: NS, letterSpacing: 0.5 },
  balAmount: { color: '#FFFFFF', fontSize: 36, fontFamily: NB, fontVariant: ['tabular-nums'], lineHeight: 42, marginTop: 2 },
  balToday: { color: '#A7F3D0', fontSize: 12, fontFamily: NS, marginTop: 2 },

  goalInfo: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
    marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  goalName: { color: '#FFFFFF', fontFamily: NB2, fontSize: 13, flex: 1 },
  goalAmounts: { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontFamily: NS },

  // ── Floating overlap card ──
  actionsCard: {
    marginHorizontal: 16, marginTop: -20,
    backgroundColor: '#FFFFFF', borderRadius: Radius.lg, padding: 16,
  },

  // ── Body ──
  body: { padding: 16, gap: 12 },

  card: { backgroundColor: '#FFFFFF', borderRadius: Radius.lg, padding: 16 },

  statsGrid: { flexDirection: 'row', alignItems: 'center' },
  statItem: { flex: 1, alignItems: 'center', gap: 2 },
  statVal: { fontSize: 18, fontFamily: NB, fontVariant: ['tabular-nums'] },
  statLbl: { fontSize: 11, fontFamily: NS, color: '#6E7491' },
  statDivider: { width: 1, height: 32, marginHorizontal: 4 },

  lvlRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lvlBadge: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#208AEF', alignItems: 'center', justifyContent: 'center' },
  lvlNum: { color: '#FFF', fontSize: 17, fontFamily: NB },
  lvlTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  xpBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  xpFill: { height: '100%', borderRadius: 4, overflow: 'hidden' },

  riskCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: 14, borderRadius: Radius.lg, backgroundColor: '#FEF2F2',
  },
  riskIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(239,68,68,0.1)', alignItems: 'center', justifyContent: 'center' },
  freezeBtn: { backgroundColor: '#DBEAFE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.sm },

  secHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  txCard: { backgroundColor: '#FFFFFF', borderRadius: Radius.lg, paddingHorizontal: 14, paddingVertical: 4 },
  div: { height: StyleSheet.hairlineWidth, backgroundColor: '#F0F0F0' },
  empty: { paddingVertical: 32, alignItems: 'center', gap: 4 },

  sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheetCard: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 24, paddingBottom: 36, paddingTop: 12,
    alignItems: 'center', gap: 8,
  },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#D1D5DB', marginBottom: 8 },
  nameInput: { width: '100%', padding: 14, borderRadius: 12, borderWidth: 1.5, fontSize: 20, fontFamily: NB, textAlign: 'center' },
  nameBtn: { width: '100%', padding: 13, borderRadius: 14, alignItems: 'center', marginTop: 4 },
});
