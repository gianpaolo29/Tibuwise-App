import { useState, useEffect, useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { TextInput } from 'react-native';
import { router } from 'expo-router';

import { ScreenContainer } from '@/components/screen-container';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BADGE_META, ALL_BADGE_KEYS } from '@/constants/game';
import { useTheme } from '@/hooks/use-theme';
import { useBalance } from '@/hooks/use-balance';
import { api } from '@/lib/api';
import { sweet } from '@/lib/alert';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearAppToken, getApiBaseUrl, setApiBaseUrl, setCachedBalance } from '@/lib/storage';
import { notifyAuthChanged } from '@/lib/auth-state';

type DeviceInfo = {
  name: string; is_online: boolean; wifi_ssid: string | null;
  pending_uploads: number; last_heartbeat_at: string | null;
};


function Row({ icon, title, sub, right, onPress, danger, loading: busy }: {
  icon: React.ComponentProps<typeof Feather>['name']; title: string; sub?: string;
  right?: React.ReactNode; onPress?: () => void; danger?: boolean; loading?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable style={s.row} onPress={onPress} disabled={busy}>
      <View style={[s.rowIco, { backgroundColor: danger ? '#FDEAEA' : t.primaryLight }]}>
        <Feather name={icon} size={16} color={danger ? t.danger : t.primary} />
      </View>
      <View style={{ flex: 1, gap: 0 }}>
        <ThemedText style={[{ fontSize: 14 }, danger && { color: t.danger }]}>{title}</ThemedText>
        {sub && <ThemedText themeColor="textSecondary" type="small">{sub}</ThemedText>}
      </View>
      {busy ? <ActivityIndicator size="small" /> : (right ?? <Feather name="chevron-right" size={16} color={t.textSecondary} />)}
    </Pressable>
  );
}

function Div() { const t = useTheme(); return <View style={[s.div, { backgroundColor: t.border }]} />; }

export default function SettingsScreen() {
  const theme = useTheme();
  const { data: bal, refresh: refreshBal } = useBalance();
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState('');
  const [keepGoalProg, setKeepGoalProg] = useState(true);
  const [withdrawing, setWithdrawing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [unpairing, setUnpairing] = useState(false);
  const [reminder, setReminder] = useState(true);
  const [showDev, setShowDev] = useState(false);
  const [baseUrl, setBaseUrl] = useState('');

  const fetchDevice = useCallback(async () => {
    try { setDevice(await api.get<DeviceInfo>('/v1/app/device')); } catch {}
  }, []);

  useEffect(() => { fetchDevice(); if (__DEV__) getApiBaseUrl().then(setBaseUrl); }, [fetchDevice]);

  const earned = new Set(bal?.badges?.map((b) => b.type) ?? []);

  const handleRename = () => { setNewName(device?.name ?? ''); setRenaming(true); };
  const submitRename = async () => {
    if (!newName.trim()) return;
    try {
      const r = await api.put<{ name: string }>('/v1/app/device', { name: newName.trim() });
      setDevice((d) => d ? { ...d, name: r.name } : d); setRenaming(false);
      sweet.success('Renamed', `Now "${r.name}".`);
    } catch { sweet.error('Error', 'Could not rename.'); }
  };

  const handleEmpty = async () => {
    const b = bal?.balance ?? 0;
    if (b <= 0) { sweet.warning('Empty jar', 'Balance is already ₱0.'); return; }
    const ok = await sweet.confirmDestructive('Empty the jar', `Withdraw ₱${b.toLocaleString()}?${keepGoalProg ? '\nGoal progress is kept.' : ''}`, 'Withdraw', 'Cancel');
    if (!ok) return;
    setWithdrawing(true);
    try {
      const r = await api.post<{ new_balance: number }>('/v1/app/withdrawals', { amount: b, note: 'Emptied jar', keep_goal_progress: keepGoalProg });
      refreshBal(); sweet.success('Done', `₱${b.toLocaleString()} withdrawn. Balance: ₱${r.new_balance.toLocaleString()}`);
    } catch { sweet.error('Error', 'Failed.'); } finally { setWithdrawing(false); }
  };

  const handleReset = async () => {
    const b = bal?.balance ?? 0;
    const ok = await sweet.confirmDestructive(
      'Reset the jar?',
      `This will zero the jar's physical counter and withdraw ₱${b.toLocaleString()}. This cannot be undone.`,
      'Reset',
      'Cancel',
    );
    if (!ok) return;
    setResetting(true);
    try {
      await api.post('/v1/app/reset');
      // Optimistic: show ₱0 immediately, server confirms on next poll
      await setCachedBalance({ ...bal!, balance: 0, today_deposits: 0, today_coins: 0, month_deposits: 0, recent_coins: [] });
      refreshBal();
      sweet.success('Jar reset', 'Balance is now ₱0.');
    } catch (e: any) {
      const msg = e?.status === 409 ? 'A reset is already pending.'
        : e?.status === 429 ? 'Too many attempts. Wait a minute.'
        : 'Failed to reset.';
      sweet.error('Error', msg);
    } finally {
      setResetting(false);
    }
  };

  const handleUnpair = async () => {
    const ok = await sweet.confirmDestructive('Unpair?', 'Jar keeps everything. You\'ll need a new code.', 'Unpair', 'Cancel');
    if (!ok) return;
    setUnpairing(true);
    try { await api.delete('/v1/app/unpair'); await clearAppToken(); notifyAuthChanged(); }
    catch { sweet.error('Error', 'Failed.'); } finally { setUnpairing(false); }
  };

  const lastSeen = device?.last_heartbeat_at ? new Date(device.last_heartbeat_at).toLocaleString() : 'Never';

  return (
    <ScreenContainer>
      <ThemedText type="title">Settings</ThemedText>

      {/* ── JAR ── */}
      <ThemedView type="backgroundElement" style={s.jarCard}>
        <View style={s.jarRow}>
          <View style={[s.jarIco, { backgroundColor: theme.primaryLight }]}>
            <ThemedText style={{ fontSize: 22 }}>🫙</ThemedText>
          </View>
          <View style={{ flex: 1, gap: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ThemedText type="smallBold">{device?.name ?? 'My jar'}</ThemedText>
              <View style={[s.dot, { backgroundColor: device?.is_online ? theme.online : theme.offline }]} />
            </View>
            <ThemedText themeColor="textSecondary" type="small">
              {device?.is_online ? `Connected · ${device.wifi_ssid ?? 'Wi-Fi'}` : `Last seen ${lastSeen}`}
            </ThemedText>
          </View>
          <Pressable onPress={handleRename} hitSlop={10}>
            <Feather name="edit-2" size={16} color={theme.textSecondary} />
          </Pressable>
        </View>
        {device?.pending_uploads ? (
          <ThemedText style={{ color: theme.warning, fontSize: 12, marginLeft: 54 }}>
            {device.pending_uploads} coin{device.pending_uploads !== 1 ? 's' : ''} pending
          </ThemedText>
        ) : null}
        <ThemedText themeColor="textSecondary" type="small" style={{ marginLeft: 54 }}>
          To change Wi-Fi, hold the button at power-on.
        </ThemedText>
      </ThemedView>

      {renaming && (
        <ThemedView type="backgroundElement" style={s.renameCard}>
          <TextInput style={[s.input, { color: theme.text, backgroundColor: theme.background }]}
            value={newName} onChangeText={setNewName} placeholder="New name" maxLength={40}
            placeholderTextColor={theme.textSecondary} autoFocus />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable style={[s.btn, { backgroundColor: theme.backgroundSelected, flex: 1 }]} onPress={() => setRenaming(false)}>
              <ThemedText style={{ fontWeight: '600' }}>Cancel</ThemedText>
            </Pressable>
            <Pressable style={[s.btn, { backgroundColor: theme.accent, flex: 1 }]} onPress={submitRename}>
              <ThemedText style={{ color: '#FFF', fontWeight: '600' }}>Save</ThemedText>
            </Pressable>
          </View>
        </ThemedView>
      )}

      {/* ── EMPTY JAR ── */}
      <Pressable onPress={handleEmpty} disabled={withdrawing}
        style={[s.emptyBtn, { backgroundColor: theme.accent }]}>
        {withdrawing ? <ActivityIndicator color="#FFF" /> : (
          <>
            <Feather name="download" size={18} color="#FFF" />
            <View>
              <ThemedText style={{ color: '#FFF', fontWeight: '700', fontSize: 15 }}>Empty the jar</ThemedText>
              <ThemedText style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>
                Balance: ₱{(bal?.balance ?? 0).toLocaleString()}
              </ThemedText>
            </View>
          </>
        )}
      </Pressable>
      <ThemedView type="backgroundElement" style={s.card}>
        <Row icon="shield" title="Keep goal progress"
          sub="Withdrawal won't reset your goal"
          right={<Switch value={keepGoalProg} onValueChange={setKeepGoalProg} trackColor={{ true: theme.accent }} />} />
      </ThemedView>

      {/* ── REMINDERS ── */}
      <ThemedText themeColor="textSecondary" style={s.label}>REMINDERS</ThemedText>
      <ThemedView type="backgroundElement" style={s.card}>
        <Row icon="clock" title="Daily reminder" sub="If nothing saved yet"
          right={<Switch value={reminder} onValueChange={setReminder} trackColor={{ true: theme.accent }} />} />
      </ThemedView>

      {/* ── BADGES ── */}
      <ThemedText themeColor="textSecondary" style={s.label}>BADGES</ThemedText>
      <ThemedView type="backgroundElement" style={s.card}>
        <View style={s.badgeGrid}>
          {ALL_BADGE_KEYS.map((key) => {
            const meta = BADGE_META[key];
            const unlocked = earned.has(key);
            return (
              <View key={key} style={[s.badgeItem, { opacity: unlocked ? 1 : 0.35 }]}>
                <View style={[s.badgeCircle, { backgroundColor: unlocked ? theme.accentLight : theme.backgroundSelected }]}>
                  <ThemedText style={{ fontSize: 20 }}>{unlocked ? meta.emoji : '🔒'}</ThemedText>
                </View>
                <ThemedText themeColor={unlocked ? 'text' : 'textSecondary'} type="small" style={{ textAlign: 'center', fontSize: 10 }}>
                  {unlocked ? meta.label : meta.hint}
                </ThemedText>
              </View>
            );
          })}
        </View>
      </ThemedView>

      {/* ── ABOUT ── */}
      <ThemedText themeColor="textSecondary" style={s.label}>ABOUT</ThemedText>
      <ThemedView type="backgroundElement" style={s.card}>
        <Row icon="info" title="Version" right={<ThemedText themeColor="textSecondary" type="small">1.0.0</ThemedText>}
          onPress={__DEV__ ? () => setShowDev(!showDev) : undefined} />
        <Div />
        <Row icon="rotate-ccw" title="Reset jar" sub="Zero the jar's counter remotely" onPress={handleReset} loading={resetting} danger />
        <Div />
        <Row icon="log-out" title="Unpair this phone" sub="Jar keeps its data" onPress={handleUnpair} loading={unpairing} danger />
      </ThemedView>

      {__DEV__ && showDev && (
        <ThemedView type="backgroundElement" style={s.renameCard}>
          <ThemedText type="smallBold">API URL</ThemedText>
          <TextInput style={[s.input, { color: theme.text, backgroundColor: theme.background }]}
            value={baseUrl} onChangeText={setBaseUrl} autoCapitalize="none" autoCorrect={false}
            placeholderTextColor={theme.textSecondary} placeholder="http://..." />
          <Pressable style={[s.btn, { backgroundColor: theme.accent }]}
            onPress={async () => { await setApiBaseUrl(baseUrl.trim()); sweet.success('Saved', 'Restart to apply.'); }}>
            <ThemedText style={{ color: '#FFF', fontWeight: '600' }}>Save</ThemedText>
          </Pressable>
          <Pressable style={[s.btn, { backgroundColor: theme.danger }]}
            onPress={async () => {
              await AsyncStorage.multiRemove(['tibuwise_cached_balance', 'tibuwise_api_base_url']);
              sweet.success('Cleared', 'Cache + URL reset. Restart the app.');
            }}>
            <ThemedText style={{ color: '#FFF', fontWeight: '600' }}>Clear cache</ThemedText>
          </Pressable>
        </ThemedView>
      )}
    </ScreenContainer>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 11, fontWeight: '700', fontFamily: 'Nunito-Bold', letterSpacing: 1, marginTop: 12, marginLeft: 4, color: '#6E7491' },
  card: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#FFFFFF' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 16, gap: 12 },
  rowIco: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  div: { height: 1, marginLeft: 62 },

  jarCard: { borderRadius: 20, padding: 16, gap: 6, backgroundColor: '#FFFFFF' },
  jarRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  jarIco: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4 },

  renameCard: { borderRadius: 20, padding: 16, gap: 10, backgroundColor: '#FFFFFF' },
  input: { borderRadius: 12, padding: 12, fontSize: 14, fontFamily: 'Nunito-SemiBold' },
  btn: { padding: 12, borderRadius: 14, alignItems: 'center' },

  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 20 },

  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 6 },
  badgeItem: { alignItems: 'center', width: '30%', gap: 6, paddingVertical: 10 },
  badgeCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
