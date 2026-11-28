import { useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { useGoals, createGoal } from '@/hooks/use-goals';
import { sweet } from '@/lib/alert';
import { api } from '@/lib/api';

const QUICK_AMOUNTS = [150, 250, 500, 1000, 2000, 5000];
const MAX_NAME = 60;
const MAX_AMOUNT = 1_000_000;
const EMOJIS = ['🎧', '👟', '🎮', '📱', '🎒', '🎁', '🏀', '🎨', '📚', '🍕', '✈️', '💰'];

function daysUntil(date: Date): number {
  return Math.max(1, Math.ceil((date.getTime() - Date.now()) / 86400000));
}

export default function GoalsScreen() {
  const theme = useTheme();
  const { data: goalsData, loading: goalsLoading, refresh } = useGoals();
  const [showForm, setShowForm] = useState(false);

  // Form — amount first
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🎯');
  const [deadlineDate, setDeadlineDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedQuick, setSelectedQuick] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const parsedAmount = parseInt(amount.replace(/,/g, ''), 10) || 0;
  const isValid = name.trim().length > 0 && parsedAmount >= 1;
  const hasActive = goalsData?.active != null;

  const handleSave = async () => {
    const errs: Record<string, string> = {};
    if (parsedAmount < 1) errs.amount = 'Enter at least ₱1.';
    else if (parsedAmount > MAX_AMOUNT) errs.amount = `Max ₱${MAX_AMOUNT.toLocaleString()}.`;
    if (name.trim().length === 0) errs.name = 'Give your goal a name.';
    if (deadlineDate && deadlineDate <= new Date()) errs.deadline = 'Must be in the future.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const safeName = `${emoji} ${name.trim()}`.slice(0, 60);
      await createGoal({
        name: safeName,
        target_amount: parsedAmount,
        deadline: deadlineDate ? deadlineDate.toISOString().slice(0, 10) : null,
        is_active: true,
      });
      setAmount(''); setName(''); setEmoji('🎯'); setDeadlineDate(null); setSelectedQuick(null); setShowForm(false);
      refresh();
      sweet.success('Goal created!', `${emoji} ${name.trim()} — ₱${parsedAmount.toLocaleString()}`);
    } catch (e) {
      sweet.error('Error', e instanceof Error ? e.message : 'Could not save goal.');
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
      sweet.success('Goal cancelled', 'You can set a new one.');
    } catch { sweet.error('Error', 'Could not cancel goal.'); }
  };

  return (
    <ThemedView style={s.flex}>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SafeAreaView style={s.flex}>
          {/* Header */}
          <View style={s.header}>
            <Pressable onPress={() => router.back()} hitSlop={12}>
              <Feather name="arrow-left" size={24} color={theme.text} />
            </Pressable>
            <ThemedText type="subtitle">Goals</ThemedText>
            {hasActive ? (
              <View style={{ width: 30 }} />
            ) : (
              <Pressable onPress={() => setShowForm(!showForm)} hitSlop={12}>
                <View style={[s.addBtn, { backgroundColor: showForm ? theme.backgroundSelected : theme.accent }]}>
                  <Feather name={showForm ? 'x' : 'plus'} size={18} color={showForm ? theme.text : '#FFF'} />
                </View>
              </Pressable>
            )}
          </View>

          <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

            {/* ── FORM (amount first) ── */}
            {showForm && !hasActive && (
              <ThemedView type="backgroundElement" style={s.form}>
                {/* Amount */}
                <View style={s.field}>
                  <ThemedText type="smallBold">How much do you need?</ThemedText>
                  <View style={[s.amountBox, { backgroundColor: theme.background }, errors.amount && s.errBorder]}>
                    <ThemedText style={s.peso}>₱</ThemedText>
                    <TextInput style={[s.amountInput, { color: theme.text }]} value={amount}
                      onChangeText={(t) => {
                        setSelectedQuick(null); const n = parseInt(t.replace(/[^0-9]/g, ''), 10);
                        setAmount(n ? (n > MAX_AMOUNT ? amount : n.toLocaleString()) : '');
                        setErrors((p) => ({ ...p, amount: '' }));
                      }}
                      placeholder="0" placeholderTextColor={theme.textSecondary} keyboardType="number-pad" autoFocus />
                  </View>
                  {errors.amount && <ThemedText style={s.err}>{errors.amount}</ThemedText>}
                  <View style={s.chips}>
                    {QUICK_AMOUNTS.map((v) => {
                      const sel = selectedQuick === v;
                      return (
                        <Pressable key={v}
                          onPress={() => { setSelectedQuick(v); setAmount(v.toLocaleString()); setErrors((p) => ({ ...p, amount: '' })); }}
                          style={[s.chip, { backgroundColor: sel ? theme.accent : theme.background, borderColor: sel ? theme.accent : theme.border }]}>
                          <ThemedText type="smallBold" style={{ color: sel ? '#FFF' : theme.text }}>₱{v.toLocaleString()}</ThemedText>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Name + Emoji */}
                <View style={s.field}>
                  <ThemedText type="smallBold">What's it for?</ThemedText>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput style={[s.input, { color: theme.text, backgroundColor: theme.background, flex: 1 }, errors.name && s.errBorder]}
                      value={name} onChangeText={(t) => { setName(t.slice(0, MAX_NAME)); setErrors((p) => ({ ...p, name: '' })); }}
                      placeholder="Earphones" placeholderTextColor={theme.textSecondary} maxLength={MAX_NAME} />
                  </View>
                  {errors.name && <ThemedText style={s.err}>{errors.name}</ThemedText>}
                  {/* Emoji picker */}
                  <View style={s.emojiRow}>
                    {EMOJIS.map((e) => (
                      <Pressable key={e} onPress={() => setEmoji(e)}
                        style={[s.emojiBtn, emoji === e && { backgroundColor: theme.accentLight, borderColor: theme.accent, borderWidth: 1.5 }]}>
                        <ThemedText style={{ fontSize: 20 }}>{e}</ThemedText>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {/* Deadline */}
                <View style={s.field}>
                  <ThemedText type="smallBold">Deadline (optional)</ThemedText>
                  <Pressable onPress={() => setShowDatePicker(true)}
                    style={[s.input, { backgroundColor: theme.background, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                    <ThemedText style={{ color: deadlineDate ? theme.text : theme.textSecondary, fontSize: 14 }}>
                      {deadlineDate ? deadlineDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Pick a date'}
                    </ThemedText>
                    <Feather name="calendar" size={16} color={theme.textSecondary} />
                  </Pressable>
                  {deadlineDate && (
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <ThemedText themeColor="textSecondary" type="small">in {daysUntil(deadlineDate)} days</ThemedText>
                      <Pressable onPress={() => setDeadlineDate(null)}>
                        <ThemedText style={{ color: theme.danger, fontSize: 12 }}>Clear</ThemedText>
                      </Pressable>
                    </View>
                  )}
                  {showDatePicker && (
                    <DateTimePicker value={deadlineDate ?? new Date(Date.now() + 86400000 * 30)} mode="date"
                      minimumDate={new Date(Date.now() + 86400000)}
                      onChange={(_, d) => { setShowDatePicker(false); if (d) setDeadlineDate(d); }} />
                  )}
                </View>

                <Pressable onPress={handleSave} disabled={!isValid || saving}
                  style={[s.saveBtn, { backgroundColor: isValid ? theme.accent : theme.backgroundSelected }]}>
                  <ThemedText style={{ color: isValid ? '#FFF' : theme.textSecondary, fontWeight: '600', fontSize: 15 }}>
                    {saving ? 'Saving…' : `Save goal${parsedAmount > 0 ? ` · ₱${parsedAmount.toLocaleString()}` : ''}`}
                  </ThemedText>
                </Pressable>
              </ThemedView>
            )}

            {/* ── ACTIVE GOAL ── */}
            {goalsData?.active && (
              <View style={s.section}>
                <ThemedText type="smallBold" themeColor="textSecondary">ACTIVE</ThemedText>
                <ThemedView type="backgroundElement" style={s.goalCard}>
                  <View style={s.goalHead}>
                    <ThemedText type="sectionTitle">{goalsData.active.goal.name}</ThemedText>
                    <ThemedText style={{ color: theme.accent, fontWeight: '700', fontSize: 16 }}>
                      {goalsData.active.progress_percent.toFixed(0)}%
                    </ThemedText>
                  </View>
                  <ThemedText themeColor="textSecondary" type="small">
                    ₱{goalsData.active.current_amount.toLocaleString()} of ₱{goalsData.active.goal.target_amount.toLocaleString()}
                  </ThemedText>
                  <View style={[s.progBg, { backgroundColor: theme.backgroundSelected }]}>
                    <View style={[s.progFill, { width: `${Math.min(100, goalsData.active.progress_percent)}%`, backgroundColor: theme.accent }]} />
                  </View>
                  <View style={s.goalFoot}>
                    <ThemedText themeColor="textSecondary" type="small">₱{goalsData.active.remaining.toLocaleString()} to go</ThemedText>
                    <ThemedText themeColor="textSecondary" type="small">
                      {goalsData.active.projected_finish_date
                        ? `~${Math.max(1, Math.ceil((new Date(goalsData.active.projected_finish_date).getTime() - Date.now()) / 86400000))} days`
                        : 'Keep saving'}
                    </ThemedText>
                  </View>
                  <Pressable onPress={handleCancel} style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                    <ThemedText style={{ color: theme.danger, fontSize: 12, fontWeight: '500' }}>Cancel goal</ThemedText>
                  </Pressable>
                </ThemedView>
              </View>
            )}

            {/* ── COMPLETED TROPHIES ── */}
            {goalsData?.completed && goalsData.completed.length > 0 && (
              <View style={s.section}>
                <ThemedText type="smallBold" themeColor="textSecondary">
                  TROPHIES ({goalsData.completed.length})
                </ThemedText>
                {goalsData.completed.map((g) => {
                  const reachedDate = g.reached_at ? new Date(g.reached_at) : null;
                  const createdDate = new Date(g.created_at ?? g.reached_at ?? Date.now());
                  const daysTaken = reachedDate ? Math.max(1, Math.ceil((reachedDate.getTime() - createdDate.getTime()) / 86400000)) : null;

                  return (
                    <ThemedView key={g.id} type="backgroundElement" style={s.trophyCard}>
                      <ThemedText style={{ fontSize: 28 }}>🏆</ThemedText>
                      <View style={{ flex: 1, gap: 1 }}>
                        <ThemedText type="smallBold">{g.name}</ThemedText>
                        <ThemedText themeColor="textSecondary" type="small">
                          Reached {reachedDate ? reachedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
                          {daysTaken ? ` · ${daysTaken} days` : ''}
                        </ThemedText>
                      </View>
                      <ThemedText style={{ color: theme.success, fontWeight: '700' }}>₱{g.target_amount.toLocaleString()}</ThemedText>
                    </ThemedView>
                  );
                })}
              </View>
            )}

            {/* Empty */}
            {goalsLoading && !goalsData && <ActivityIndicator style={{ paddingVertical: 40 }} color={theme.accent} />}
            {!goalsLoading && !goalsData?.active && (!goalsData?.completed || goalsData.completed.length === 0) && !showForm && (
              <Pressable onPress={() => setShowForm(true)} style={[s.emptyCard, { backgroundColor: theme.accentLight }]}>
                <Feather name="target" size={28} color={theme.accent} />
                <ThemedText style={{ color: theme.accent, fontWeight: '700', fontSize: 16 }}>Set your first goal</ThemedText>
                <ThemedText style={{ color: theme.accent, fontSize: 13, opacity: 0.7 }}>Give your coins a purpose</ThemedText>
              </Pressable>
            )}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  addBtn: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingHorizontal: 16, paddingBottom: 32, gap: 16 },

  // Form
  form: { borderRadius: 14, padding: 16, gap: 16 },
  field: { gap: 8 },
  input: { borderRadius: 10, padding: 12, fontSize: 14 },
  amountBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 16 },
  peso: { fontSize: 32, fontWeight: '800' },
  amountInput: { flex: 1, fontSize: 32, fontWeight: '800', paddingVertical: 12, paddingLeft: 4, fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1 },
  emojiRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  emojiBtn: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  errBorder: { borderWidth: 1, borderColor: '#E54D4D' },
  err: { color: '#E54D4D', fontSize: 12 },
  saveBtn: { padding: 14, borderRadius: 14, alignItems: 'center' },

  // Goal card
  section: { gap: 8 },
  goalCard: { borderRadius: 14, padding: 14, gap: 6 },
  goalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progBg: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progFill: { height: '100%', borderRadius: 3 },
  goalFoot: { flexDirection: 'row', justifyContent: 'space-between' },

  // Trophies
  trophyCard: { borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },

  // Empty
  emptyCard: { borderRadius: 14, padding: 24, alignItems: 'center', gap: 6 },
});
