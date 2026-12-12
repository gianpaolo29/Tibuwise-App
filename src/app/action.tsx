import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import Svg, { Circle } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Shadow } from '@/constants/theme';
import { useGoals, createGoal } from '@/hooks/use-goals';
import { sweet } from '@/lib/alert';
import { api } from '@/lib/api';
import { notifyGoalChanged } from '@/lib/goal-state';

const NB = 'Nunito-ExtraBold';
const NB2 = 'Nunito-Bold';
const NS = 'Nunito-SemiBold';
const NR = 'Nunito-Regular';

const MAX_NAME = 60;
const MAX_AMOUNT = 1_000_000;

const MOODS: { icon: keyof typeof Feather.glyphMap; label: string; color: string; bg: string }[] = [
  { icon: 'headphones', label: 'Audio',    color: '#EF4444', bg: '#FEE2E2' },
  { icon: 'smartphone', label: 'Phone',    color: '#F97316', bg: '#FFEDD5' },
  { icon: 'star',       label: 'Wishlist', color: '#EAB308', bg: '#FEF9C3' },
  { icon: 'gift',       label: 'Gift',     color: '#10B981', bg: '#D1FAE5' },
  { icon: 'heart',      label: 'Health',   color: '#EC4899', bg: '#FCE7F3' },
  { icon: 'book',       label: 'Study',    color: '#8B5CF6', bg: '#EDE9FE' },
  { icon: 'map-pin',    label: 'Travel',   color: '#0EA5E9', bg: '#E0F2FE' },
  { icon: 'home',       label: 'Home',     color: '#6366F1', bg: '#E0E7FF' },
];

const RING_SIZE = 64;
const RING_STROKE = 5;
const RING_R = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRC = 2 * Math.PI * RING_R;

type HistoryFilter = 'all' | 'completed' | 'cancelled';

function daysUntil(date: Date): number {
  return Math.max(1, Math.ceil((date.getTime() - Date.now()) / 86400000));
}

export default function GoalsScreen() {
  const insets = useSafeAreaInsets();
  const { data: goalsData, loading: goalsLoading, refresh } = useGoals();
  const hasActive = goalsData?.active != null;

  // Form state
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedMood, setSelectedMood] = useState(0);
  const [deadlineDate, setDeadlineDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // History filter
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const parsedAmount = parseInt(amount.replace(/[^0-9]/g, ''), 10) || 0;
  const defaultDeadline = useMemo(() => new Date(Date.now() + 86400000 * 30), []);
  const minDeadline = useMemo(() => new Date(Date.now() + 86400000), []);
  const now = useMemo(() => Date.now(), []);

  const pastGoals = useMemo(() => {
    const all = goalsData?.completed ?? [];
    if (filter === 'all') return all;
    return all.filter((g) => g.status === filter);
  }, [goalsData?.completed, filter]);

  const completedCount = (goalsData?.completed ?? []).filter((g) => g.status === 'completed').length;
  const cancelledCount = (goalsData?.completed ?? []).filter((g) => g.status === 'cancelled').length;
  const totalSaved = (goalsData?.completed ?? [])
    .filter((g) => g.status === 'completed')
    .reduce((sum, g) => sum + g.target_amount, 0);

  const resetForm = () => {
    setName(''); setAmount(''); setSelectedMood(0); setDeadlineDate(null); setStep(1); setErrors({});
  };

  const handleContinue = () => {
    const errs: Record<string, string> = {};
    if (name.trim().length === 0) errs.name = 'Enter a goal name.';
    if (parsedAmount < 1) errs.amount = 'Enter at least \u20B11.';
    else if (parsedAmount > MAX_AMOUNT) errs.amount = `Max \u20B1${MAX_AMOUNT.toLocaleString()}.`;
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setStep(2);
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await createGoal({
        name: name.trim(),
        target_amount: parsedAmount,
        deadline: deadlineDate ? deadlineDate.toISOString().slice(0, 10) : null,
        is_active: true,
      });
      resetForm();
      refresh();
      notifyGoalChanged();
      await sweet.successModal('Goal Created!', `${name.trim()}\nTarget: \u20B1 ${parsedAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`);
      router.back();
    } catch (e) {
      sweet.errorModal('Error', e instanceof Error ? e.message : 'Could not save goal.');
    } finally { setSaving(false); }
  };

  const handleCancel = async () => {
    if (!goalsData?.active?.goal?.id) return;
    const confirmed = await sweet.confirmDestructive(
      'Cancel goal?', `Stop tracking "${goalsData.active.goal.name}"?\nYour coins are kept.`,
      'Cancel goal', 'Keep it',
    );
    if (!confirmed) return;
    try {
      await api.delete(`/v1/app/goals/${goalsData.active.goal.id}`);
      refresh();
      notifyGoalChanged();
      sweet.deleteModal('Goal Cancelled', 'You can set a new one anytime.');
    } catch { sweet.errorModal('Error', 'Could not cancel goal.'); }
  };

  // Loading
  if (goalsLoading && !goalsData) {
    return (
      <View style={s.flex}>
        <SafeAreaView style={[s.flex, { justifyContent: 'center', alignItems: 'center' }]}>
          <ActivityIndicator size="large" color="#208AEF" />
        </SafeAreaView>
      </View>
    );
  }

  // ══════ NO ACTIVE GOAL → CREATION FLOW ══════
  if (!hasActive) {
    return (
      <View style={s.flex}>
        <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <SafeAreaView style={s.flex}>
            {/* Header */}
            <View style={s.header}>
              <Pressable onPress={() => { if (step === 2) setStep(1); else router.back(); }} hitSlop={12}>
                <Feather name="arrow-left" size={20} color="#1F2937" />
              </Pressable>
              <View style={s.stepIndicator}>
                <View style={[s.stepDot, s.stepDotActive]} />
                <View style={[s.stepLine, step >= 2 && s.stepLineActive]} />
                <View style={[s.stepDot, step >= 2 && s.stepDotActive]} />
              </View>
              <ThemedText style={s.stepLabel}>{`${step}/2`}</ThemedText>
            </View>

            <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* ── STEP 1: Setup ── */}
              {step === 1 ? (
                <View style={s.formWrap}>
                  {/* Title + subtitle */}
                  <View>
                    <ThemedText style={s.pageTitle}>Set up your goal</ThemedText>
                    <ThemedText style={s.pageSub}>Choose a category and set your target</ThemedText>
                  </View>

                  {/* Category selector — 2 rows of 4 */}
                  <ThemedText style={s.sectionLabel}>SELECT A CATEGORY</ThemedText>
                  <View style={s.moodGrid}>
                    {MOODS.map((m, i) => {
                      const sel = selectedMood === i;
                      return (
                        <Pressable key={i} onPress={() => setSelectedMood(i)} style={s.moodItem}>
                          <View style={[s.moodCircle, { backgroundColor: m.bg }, sel && s.moodCircleSel]}>
                            <Feather name={m.icon} size={22} color={sel ? '#208AEF' : m.color} />
                            {sel ? (
                              <View style={s.moodCheck}>
                                <Feather name="check" size={8} color="#FFF" />
                              </View>
                            ) : null}
                          </View>
                          <ThemedText style={[s.moodLabel, sel && { color: '#208AEF' }]}>{m.label}</ThemedText>
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* Goal details card */}
                  <ThemedText style={s.sectionLabel}>GOAL DETAILS</ThemedText>
                  <View style={[s.card, Shadow.sm]}>
                    {/* Name */}
                    <View style={s.fieldGroup}>
                      <ThemedText style={s.fieldLabel}>Goal name</ThemedText>
                      <TextInput
                        style={s.fieldInput}
                        value={name}
                        onChangeText={(t) => { setName(t.slice(0, MAX_NAME)); setErrors((p) => ({ ...p, name: '' })); }}
                        placeholder="e.g. New Phone"
                        placeholderTextColor="#C0C0C0"
                        maxLength={MAX_NAME}
                      />
                      {errors.name ? <ThemedText style={s.errText}>{errors.name}</ThemedText> : null}
                    </View>
                    <View style={s.divider} />

                    {/* Due date */}
                    <Pressable onPress={() => setShowDatePicker(true)} style={s.fieldGroup}>
                      <ThemedText style={s.fieldLabel}>Due date</ThemedText>
                      <View style={s.dateFieldRow}>
                        <ThemedText style={[s.fieldValue, !deadlineDate && { color: '#C0C0C0' }]}>
                          {deadlineDate ? deadlineDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'Select date'}
                        </ThemedText>
                        <Feather name="calendar" size={18} color="#208AEF" />
                      </View>
                    </Pressable>
                    {showDatePicker ? (
                      <DateTimePicker value={deadlineDate ?? defaultDeadline} mode="date" minimumDate={minDeadline}
                        onChange={(_, d) => { setShowDatePicker(false); if (d) setDeadlineDate(d); }} />
                    ) : null}
                    <View style={s.divider} />

                    {/* Amount */}
                    <View style={s.fieldGroup}>
                      <ThemedText style={s.fieldLabel}>Goal amount</ThemedText>
                      <View style={s.amountFieldRow}>
                        <ThemedText style={s.amountPeso}>{'\u20B1'}</ThemedText>
                        <TextInput
                          style={s.amountFieldInput}
                          value={amount}
                          onChangeText={(t) => {
                            const n = parseInt(t.replace(/[^0-9]/g, ''), 10);
                            setAmount(n ? (n > MAX_AMOUNT ? amount : n.toLocaleString()) : '');
                            setErrors((p) => ({ ...p, amount: '' }));
                          }}
                          placeholder="0" placeholderTextColor="#C0C0C0" keyboardType="number-pad"
                        />
                      </View>
                      {errors.amount ? <ThemedText style={s.errText}>{errors.amount}</ThemedText> : null}

                      {/* Quick amount chips */}
                      <View style={s.suggestRow}>
                        {[100, 500, 1000, 5000].map((v) => {
                          const sel = parsedAmount === v;
                          return (
                            <Pressable key={v} onPress={() => { setAmount(v.toLocaleString()); setErrors((p) => ({ ...p, amount: '' })); }}
                              style={[s.suggestChip, sel && s.suggestChipActive]}>
                              <ThemedText style={[s.suggestTxt, sel && s.suggestTxtActive]}>{`\u20B1${v.toLocaleString()}`}</ThemedText>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  </View>

                </View>
              ) : null}

              {/* ── STEP 2: Confirm ── */}
              {step === 2 ? (() => {
                const selectedMoodData = MOODS[selectedMood];
                const hasDl = !!deadlineDate;
                const dlDays = hasDl ? daysUntil(deadlineDate!) : 0;
                const dailySave = hasDl && dlDays > 0 ? parsedAmount / dlDays : 0;
                const weeklySave = dailySave * 7;

                return (
                  <View style={s.formWrap}>
                    {/* Title */}
                    <View>
                      <ThemedText style={s.pageTitle}>Confirm goal</ThemedText>
                      <ThemedText style={s.pageSub}>Review your savings goal details</ThemedText>
                    </View>

                    {/* Hero card */}
                    <View style={[s.card, Shadow.sm, s.heroCard]}>
                      <View style={[s.heroIcon, { backgroundColor: selectedMoodData.bg }]}>
                        <Feather name={selectedMoodData.icon} size={24} color={selectedMoodData.color} />
                      </View>
                      <ThemedText style={s.heroName}>{name.trim()}</ThemedText>
                      <ThemedText style={s.heroAmount}>{`\u20B1 ${parsedAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}</ThemedText>
                      <ThemedText style={s.heroLabel}>Target Amount</ThemedText>
                    </View>

                    {/* Summary card */}
                    <View style={[s.card, Shadow.sm]}>
                      <View style={s.summaryRow}>
                        <View style={s.summaryIconWrap}>
                          <Feather name="tag" size={14} color="#208AEF" />
                        </View>
                        <ThemedText style={s.summaryLabel}>Goal Name</ThemedText>
                        <ThemedText style={s.summaryValue}>{name.trim()}</ThemedText>
                      </View>
                      <View style={s.divider} />
                      <View style={s.summaryRow}>
                        <View style={s.summaryIconWrap}>
                          <Feather name="calendar" size={14} color="#208AEF" />
                        </View>
                        <ThemedText style={s.summaryLabel}>Due Date</ThemedText>
                        <ThemedText style={s.summaryValue}>
                          {hasDl ? deadlineDate!.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'No deadline'}
                        </ThemedText>
                      </View>
                      <View style={s.divider} />
                      <View style={s.summaryRow}>
                        <View style={s.summaryIconWrap}>
                          <Feather name="dollar-sign" size={14} color="#208AEF" />
                        </View>
                        <ThemedText style={s.summaryLabel}>Amount</ThemedText>
                        <ThemedText style={[s.summaryValue, { fontFamily: NB2, color: '#208AEF' }]}>
                          {`\u20B1 ${parsedAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                        </ThemedText>
                      </View>
                    </View>

                    {/* Savings plan (only if deadline set) */}
                    {hasDl ? (
                      <View style={[s.card, Shadow.sm, { padding: 16 }]}>
                        <View style={s.planHeader}>
                          <Feather name="bar-chart-2" size={16} color="#208AEF" />
                          <ThemedText style={s.planTitle}>Your Savings Plan</ThemedText>
                        </View>
                        <View style={s.planGrid}>
                          <View style={s.planItem}>
                            <ThemedText style={s.planValue}>{`\u20B1${Math.ceil(dailySave).toLocaleString()}`}</ThemedText>
                            <ThemedText style={s.planLabel}>per day</ThemedText>
                          </View>
                          <View style={s.planDivider} />
                          <View style={s.planItem}>
                            <ThemedText style={s.planValue}>{`\u20B1${Math.ceil(weeklySave).toLocaleString()}`}</ThemedText>
                            <ThemedText style={s.planLabel}>per week</ThemedText>
                          </View>
                          <View style={s.planDivider} />
                          <View style={s.planItem}>
                            <ThemedText style={s.planValue}>{`${dlDays}`}</ThemedText>
                            <ThemedText style={s.planLabel}>days left</ThemedText>
                          </View>
                        </View>
                      </View>
                    ) : null}

                    {/* Motivational card */}
                    <View style={s.tipCard}>
                      <Feather name="info" size={16} color="#208AEF" />
                      <ThemedText style={s.tipText}>
                        {hasDl
                          ? `Save just \u20B1${Math.ceil(dailySave).toLocaleString()} a day and you'll reach your goal in ${dlDays} days!`
                          : 'Every coin counts! Drop coins regularly and watch your savings grow.'}
                      </ThemedText>
                    </View>

                  </View>
                );
              })() : null}

              {/* ── Past goals below form ── */}
              {(goalsData?.completed?.length ?? 0) > 0 ? (
                <View style={{ gap: 8, marginTop: 8 }}>
                  <ThemedText style={s.sectionLabel}>{`PREVIOUS GOALS (${goalsData!.completed.length})`}</ThemedText>
                  {goalsData!.completed.slice(0, 3).map((g) => (
                    <GoalHistoryCard key={g.id} goal={g} now={now} />
                  ))}
                </View>
              ) : null}
            </ScrollView>

          </SafeAreaView>

          {/* ── Fixed bottom button ── */}
          <View style={[s.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            {step === 1 ? (
              <Pressable onPress={handleContinue}>
                <LinearGradient colors={['#208AEF', '#1565C0']} style={s.ctaBtn}>
                  <ThemedText style={s.ctaBtnTxt}>Continue</ThemedText>
                </LinearGradient>
              </Pressable>
            ) : (
              <Pressable onPress={handleConfirm} disabled={saving}>
                <LinearGradient colors={['#208AEF', '#1565C0']} style={s.ctaBtn}>
                  {saving ? <ActivityIndicator color="#FFF" size="small" /> : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Feather name="zap" size={18} color="#FFF" />
                      <ThemedText style={s.ctaBtnTxt}>Start Saving</ThemedText>
                    </View>
                  )}
                </LinearGradient>
              </Pressable>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ══════ HAS ACTIVE GOAL → GOAL DETAILS + HISTORY ══════
  const g = goalsData!.active!;
  const pct = Math.min(100, g.progress_percent);
  const offset = RING_CIRC - (pct / 100) * RING_CIRC;

  return (
    <View style={s.flex}>
      <SafeAreaView style={s.flex}>
        {/* Header */}
        <View style={s.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Feather name="arrow-left" size={20} color="#1F2937" />
          </Pressable>
          <ThemedText style={s.headerTitle}>My Goal</ThemedText>
          <View style={{ width: 20 }} />
        </View>

        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {/* Active goal card */}
          <View style={[s.card, Shadow.sm, { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20 }]}>
            <View style={{ width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
              <Svg width={RING_SIZE} height={RING_SIZE} style={{ position: 'absolute' }}>
                <Circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R} stroke="#EFF6FF" strokeWidth={RING_STROKE} fill="none" />
                <Circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
                  stroke="#208AEF" strokeWidth={RING_STROKE} fill="none" strokeLinecap="round"
                  strokeDasharray={`${RING_CIRC}`} strokeDashoffset={offset}
                  transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`} />
              </Svg>
              <ThemedText style={{ fontSize: 15, fontFamily: NB, color: '#208AEF' }}>{`${Math.round(pct)}%`}</ThemedText>
            </View>
            <ThemedText style={{ fontSize: 16, fontFamily: NB, color: '#1F2937' }}>{g.goal.name}</ThemedText>
            <ThemedText style={{ fontSize: 12, fontFamily: NR, color: '#9CA3AF', marginTop: 2 }}>
              {`\u20B1 ${g.current_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} of \u20B1 ${g.goal.target_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
            </ThemedText>
            <View style={{ flexDirection: 'row', marginTop: 16, width: '100%' }}>
              <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                <ThemedText style={{ fontSize: 14, fontFamily: NB2, color: '#1F2937' }}>{`\u20B1${g.remaining.toLocaleString()}`}</ThemedText>
                <ThemedText style={{ fontSize: 10, fontFamily: NR, color: '#9CA3AF' }}>Remaining</ThemedText>
              </View>
              <View style={{ width: 1, height: 24, backgroundColor: '#F0F0F0' }} />
              <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                <ThemedText style={{ fontSize: 14, fontFamily: NB2, color: '#1F2937' }}>
                  {g.projected_finish_date ? `${Math.max(1, Math.ceil((new Date(g.projected_finish_date).getTime() - now) / 86400000))}d` : '--'}
                </ThemedText>
                <ThemedText style={{ fontSize: 10, fontFamily: NR, color: '#9CA3AF' }}>Est. Days</ThemedText>
              </View>
            </View>
            <Pressable onPress={handleCancel} style={s.cancelGoalBtn}>
              <Feather name="x" size={12} color="#EF4444" />
              <ThemedText style={{ fontSize: 12, fontFamily: NS, color: '#EF4444' }}>Cancel goal</ThemedText>
            </Pressable>
          </View>

          {/* ── Goal History ── */}
          {(goalsData?.completed?.length ?? 0) > 0 ? (
            <View style={{ gap: 10 }}>
              {/* Summary */}
              <View style={[s.card, Shadow.sm, { flexDirection: 'row', padding: 14 }]}>
                <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                  <ThemedText style={{ fontSize: 14, fontFamily: NB, color: '#208AEF' }}>{`\u20B1${totalSaved.toLocaleString()}`}</ThemedText>
                  <ThemedText style={{ fontSize: 9, fontFamily: NR, color: '#9CA3AF' }}>Total Saved</ThemedText>
                </View>
                <View style={{ width: 1, height: 24, backgroundColor: '#F0F0F0' }} />
                <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                  <ThemedText style={{ fontSize: 14, fontFamily: NB, color: '#10B981' }}>{completedCount}</ThemedText>
                  <ThemedText style={{ fontSize: 9, fontFamily: NR, color: '#9CA3AF' }}>Completed</ThemedText>
                </View>
                <View style={{ width: 1, height: 24, backgroundColor: '#F0F0F0' }} />
                <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                  <ThemedText style={{ fontSize: 14, fontFamily: NB, color: '#9CA3AF' }}>{cancelledCount}</ThemedText>
                  <ThemedText style={{ fontSize: 9, fontFamily: NR, color: '#9CA3AF' }}>Cancelled</ThemedText>
                </View>
              </View>

              {/* Filter */}
              <View style={s.filterRow}>
                {(['all', 'completed', 'cancelled'] as HistoryFilter[]).map((f) => {
                  const active = filter === f;
                  return (
                    <Pressable key={f} onPress={() => setFilter(f)} style={[s.filterChip, active && s.filterChipActive]}>
                      <ThemedText style={[s.filterTxt, active && s.filterTxtActive]}>
                        {f === 'all' ? 'All' : f === 'completed' ? 'Completed' : 'Cancelled'}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>

              {/* List */}
              {pastGoals.map((goal) => (
                <GoalHistoryCard key={goal.id} goal={goal} now={now} />
              ))}

              {pastGoals.length === 0 ? (
                <ThemedText style={{ textAlign: 'center', color: '#9CA3AF', fontFamily: NR, fontSize: 13, paddingVertical: 24 }}>
                  No {filter} goals yet
                </ThemedText>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

// ── Goal History Card ──
function GoalHistoryCard({ goal, now }: { goal: { id: number; name: string; target_amount: number; status: string; reached_at: string | null; created_at: string | null; updated_at: string | null }; now: number }) {
  const isCompleted = goal.status === 'completed';
  const date = goal.reached_at ?? goal.updated_at ?? goal.created_at;
  const dateStr = date ? new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  const createdDate = goal.created_at ? new Date(goal.created_at) : null;
  const endDate = date ? new Date(date) : null;
  const daysTaken = createdDate && endDate ? Math.max(1, Math.ceil((endDate.getTime() - createdDate.getTime()) / 86400000)) : null;

  return (
    <View style={[hc.card, Shadow.sm]}>
      <View style={hc.row}>
        <View style={[hc.icon, { backgroundColor: isCompleted ? '#ECFDF5' : '#FEF2F2' }]}>
          <Feather name={isCompleted ? 'check-circle' : 'x-circle'} size={16} color={isCompleted ? '#10B981' : '#EF4444'} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText style={hc.name}>{goal.name}</ThemedText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <ThemedText style={hc.date}>{dateStr}</ThemedText>
            {daysTaken ? <ThemedText style={hc.date}>{`\u00B7 ${daysTaken}d`}</ThemedText> : null}
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <ThemedText style={[hc.amount, { color: isCompleted ? '#10B981' : '#9CA3AF' }]}>
            {`\u20B1${goal.target_amount.toLocaleString()}`}
          </ThemedText>
          <View style={[hc.statusPill, { backgroundColor: isCompleted ? '#ECFDF5' : '#FEF2F2' }]}>
            <ThemedText style={[hc.statusTxt, { color: isCompleted ? '#059669' : '#DC2626' }]}>
              {isCompleted ? 'Completed' : 'Cancelled'}
            </ThemedText>
          </View>
        </View>
      </View>
    </View>
  );
}

const hc = StyleSheet.create({
  card: { backgroundColor: '#FFF', borderRadius: 14, padding: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 14, fontFamily: 'Nunito-SemiBold', color: '#1F2937' },
  date: { fontSize: 11, fontFamily: 'Nunito-Regular', color: '#9CA3AF' },
  amount: { fontSize: 15, fontFamily: 'Nunito-Bold', fontVariant: ['tabular-nums'] },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusTxt: { fontSize: 10, fontFamily: 'Nunito-SemiBold' },
});

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#F8F9FB' },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10 },
  headerTitle: { fontSize: 17, fontFamily: NB2, color: '#1F2937' },
  stepIndicator: { flexDirection: 'row', alignItems: 'center' },
  stepDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#D1D5DB' },
  stepDotActive: { backgroundColor: '#208AEF' },
  stepLine: { width: 48, height: 3, backgroundColor: '#D1D5DB', borderRadius: 1.5 },
  stepLineActive: { backgroundColor: '#208AEF' },
  stepLabel: { fontSize: 13, fontFamily: NS, color: '#9CA3AF' },

  // Scroll & bottom
  scroll: { paddingHorizontal: 20, paddingBottom: 100, gap: 12 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, backgroundColor: '#F8F9FB', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E5E7EB' },

  // Form
  formWrap: { gap: 12 },
  pageTitle: { fontSize: 26, lineHeight: 34, fontFamily: NB, color: '#1F2937' },
  pageSub: { fontSize: 13, fontFamily: NR, color: '#9CA3AF', marginTop: 2 },
  sectionLabel: { fontSize: 11, fontFamily: NB2, color: '#9CA3AF', letterSpacing: 1.2 },

  // Category grid — 2 rows of 4
  moodGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  moodItem: { width: '23%', alignItems: 'center', gap: 4 },
  moodCircle: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  moodCircleSel: { borderWidth: 2.5, borderColor: '#208AEF' },
  moodCheck: { position: 'absolute', bottom: -2, right: -2, width: 18, height: 18, borderRadius: 9, backgroundColor: '#208AEF', alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#F8F9FB' },
  moodLabel: { fontSize: 10, fontFamily: NS, color: '#9CA3AF' },

  // Card
  card: { backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden' },

  // Fields
  fieldGroup: { paddingHorizontal: 20, paddingVertical: 16 },
  fieldLabel: { fontSize: 12, fontFamily: NS, color: '#208AEF', marginBottom: 6 },
  fieldInput: { fontSize: 17, fontFamily: NS, color: '#1F2937', padding: 0 },
  fieldValue: { fontSize: 17, fontFamily: NS, color: '#1F2937' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#F0F0F0', marginHorizontal: 20 },
  dateFieldRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  // Amount
  amountFieldRow: { flexDirection: 'row', alignItems: 'center' },
  amountPeso: { fontSize: 28, lineHeight: 36, fontFamily: NB, color: '#208AEF' },
  amountFieldInput: { flex: 1, fontSize: 28, lineHeight: 36, fontFamily: NB, color: '#1F2937', padding: 0, marginLeft: 4 },

  // Suggestions
  suggestRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  suggestChip: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: '#F3F4F6', alignItems: 'center' },
  suggestChipActive: { backgroundColor: '#208AEF' },
  suggestTxt: { fontSize: 13, fontFamily: NS, color: '#6B7280' },
  suggestTxtActive: { color: '#FFF' },

  errText: { fontSize: 12, fontFamily: NR, color: '#EF4444', marginTop: 4 },

  // Savings plan preview
  planHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  planTitle: { fontSize: 13, fontFamily: NS, color: '#208AEF' },
  planGrid: { flexDirection: 'row', alignItems: 'center' },
  planItem: { flex: 1, alignItems: 'center', gap: 2 },
  planValue: { fontSize: 16, fontFamily: NB, color: '#1F2937' },
  planLabel: { fontSize: 10, fontFamily: NR, color: '#9CA3AF' },
  planDivider: { width: 1, height: 28, backgroundColor: '#F0F0F0' },

  // CTA button
  ctaBtn: { paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  ctaBtnTxt: { fontSize: 16, fontFamily: NB2, color: '#FFF' },

  // Confirm — hero card
  heroCard: { alignItems: 'center', paddingVertical: 20, paddingHorizontal: 20 },
  heroIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  heroName: { fontSize: 16, fontFamily: NB2, color: '#1F2937', textAlign: 'center' },
  heroAmount: { fontSize: 32, lineHeight: 40, fontFamily: NB, color: '#1F2937', marginTop: 2, fontVariant: ['tabular-nums'] },
  heroLabel: { fontSize: 11, fontFamily: NR, color: '#9CA3AF', marginTop: 2 },

  // Confirm — summary
  summaryRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13, gap: 10 },
  summaryIconWrap: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  summaryLabel: { fontSize: 12, fontFamily: NS, color: '#9CA3AF' },
  summaryValue: { fontSize: 13, fontFamily: NS, color: '#1F2937', textAlign: 'right', flex: 1 },

  // Tip card
  tipCard: { flexDirection: 'row', gap: 10, backgroundColor: '#EFF6FF', borderRadius: 14, padding: 14, alignItems: 'flex-start' },
  tipText: { flex: 1, fontSize: 12, fontFamily: NR, color: '#1E40AF', lineHeight: 18 },

  // Edit link
  editLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8 },

  // Active goal
  cancelGoalBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 16, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#FEF2F2' },

  // History filters
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#E5E7EB' },
  filterChipActive: { borderColor: '#208AEF', backgroundColor: '#EFF6FF' },
  filterTxt: { fontSize: 12, fontFamily: NS, color: '#9CA3AF' },
  filterTxtActive: { color: '#208AEF' },
});
