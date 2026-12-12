import { useState, useEffect, useCallback } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';

import { ThemedText } from '@/components/themed-text';
import { ProfileSkeleton } from '@/components/skeleton';
import { BADGE_META, ALL_BADGE_KEYS } from '@/constants/game';
import { BOTTOM_BAR_HEIGHT } from '@/components/custom-tab-bar';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useBalance } from '@/hooks/use-balance';
import { api } from '@/lib/api';
import { sweet } from '@/lib/alert';
import {
  clearAppToken, setCachedBalance,
  getFullName, setFullName as storeFullName,
  getAvatarUrl, setAvatarUrl as storeAvatarUrl,
  setUserName, getPhoneId,
} from '@/lib/storage';
import { disconnectEcho } from '@/lib/echo';
import { notifyAuthChanged, notifyProfileChanged } from '@/lib/auth-state';

const NB = 'Nunito-ExtraBold';
const NB2 = 'Nunito-Bold';
const NS = 'Nunito-SemiBold';
const NR = 'Nunito-Regular';

type DeviceInfo = {
  name: string; full_name: string | null; avatar_url: string | null;
  is_online: boolean; wifi_ssid: string | null;
  pending_uploads: number; last_heartbeat_at: string | null;
};

// ── Row item for action lists ──
function ActionRow({ icon, title, sub, right, onPress, danger, loading: busy }: {
  icon: React.ComponentProps<typeof Feather>['name']; title: string; sub?: string;
  right?: React.ReactNode; onPress?: () => void; danger?: boolean; loading?: boolean;
}) {
  return (
    <Pressable style={s.actionRow} onPress={onPress} disabled={busy}>
      <View style={[s.actionIco, { backgroundColor: danger ? '#FEE2E2' : '#EFF6FF' }]}>
        <Feather name={icon} size={16} color={danger ? '#EF4444' : '#208AEF'} />
      </View>
      <View style={{ flex: 1 }}>
        <ThemedText style={[s.actionTitle, danger && { color: '#EF4444' }]}>{title}</ThemedText>
        {sub ? <ThemedText style={s.actionSub}>{sub}</ThemedText> : null}
      </View>
      {busy ? <ActivityIndicator size="small" /> : (right ?? <Feather name="chevron-right" size={14} color="#9CA3AF" />)}
    </Pressable>
  );
}

function Divider() {
  return <View style={s.divider} />;
}

// ── Badge ring sizes ──
const BADGE_RING_SIZE = 54;
const BADGE_RING_STROKE = 2.5;
const BADGE_RING_R = (BADGE_RING_SIZE - BADGE_RING_STROKE) / 2;

export default function SettingsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { data: bal, loading: balLoading, refresh: refreshBal } = useBalance();
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [editing, setEditing] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [unpairing, setUnpairing] = useState(false);

  const fetchDevice = useCallback(async () => {
    try {
      const d = await api.get<DeviceInfo>('/v1/app/device');
      setDevice(d);
      if (d.full_name) await storeFullName(d.full_name);
      if (d.avatar_url) { setAvatarUri(d.avatar_url); await storeAvatarUrl(d.avatar_url); }
    } catch {}
  }, []);

  useEffect(() => {
    fetchDevice();
    getAvatarUrl().then((url) => { if (url) setAvatarUri(url); });
    getFullName().then((name) => { if (name) setEditFullName(name); });
  }, [fetchDevice]);

  const earned = new Set(bal?.badges?.map((b) => b.type) ?? []);
  const lvl = bal?.level;
  const strk = bal?.streak;
  const balance = bal?.balance ?? 0;

  // ── Profile editing ──
  const startEdit = () => {
    setEditFullName(device?.full_name ?? '');
    setEditing(true);
  };

  // Derive display/LCD name from first name (max 7 chars)
  const deriveDisplayName = (fullName: string) => {
    const first = fullName.trim().split(/\s+/)[0] ?? '';
    return first.substring(0, 7);
  };

  const saveProfile = async () => {
    const fullName = editFullName.trim();
    if (!fullName || fullName.length < 2) { sweet.warning('Name too short', 'Enter your full name.'); return; }
    const displayName = deriveDisplayName(fullName);
    if (displayName.length < 2) { sweet.warning('Name too short', 'At least 2 characters.'); return; }
    setSavingProfile(true);
    try {
      const r = await api.put<{ name: string; full_name: string | null }>('/v1/app/device', {
        name: displayName,
        full_name: fullName,
      });
      setDevice((d) => d ? { ...d, name: r.name, full_name: r.full_name } : d);
      await setUserName(displayName);
      await storeFullName(fullName);
      setEditing(false);
      notifyProfileChanged();
      sweet.successModal('Profile Updated', `Hi ${displayName}!`);
    } catch (err: any) {
      console.error('[Profile] Save failed:', err?.message ?? err);
      sweet.errorModal('Save Failed', err?.message ?? 'Could not save profile.');
    } finally { setSavingProfile(false); }
  };

  // ── Avatar picker ──
  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    setUploadingAvatar(true);

    try {
      const uri = asset.uri;
      const filename = uri.split('/').pop() ?? 'avatar.jpg';
      const ext = filename.split('.').pop()?.toLowerCase() ?? 'jpg';
      const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';

      console.log('[Avatar] Uploading:', { uri, filename, mimeType });

      const formData = new FormData();
      formData.append('avatar', {
        uri,
        name: filename,
        type: mimeType,
      } as any);

      const r = await api.upload<{ avatar_url: string }>('/v1/app/avatar', formData);
      setAvatarUri(r.avatar_url);
      await storeAvatarUrl(r.avatar_url);
      setDevice((d) => d ? { ...d, avatar_url: r.avatar_url } : d);
      notifyProfileChanged();
      sweet.successModal('Photo Updated', 'Your profile photo has been saved.');
    } catch (err: any) {
      console.error('[Avatar] Upload failed:', err?.message ?? err);
      sweet.errorModal('Upload Failed', err?.message ?? 'Could not upload photo.');
    } finally { setUploadingAvatar(false); }
  };

  // ── Actions ──
  const handleEmptyReset = async () => {
    if (balance <= 0) { sweet.warning('Empty jar', 'Balance is already \u20B10.'); return; }
    const ok = await sweet.confirmDestructive(
      'Empty the jar?',
      `This will withdraw \u20B1${balance.toLocaleString()} and reset the jar's counter to zero.`,
      'Empty & Reset', 'Cancel',
    );
    if (!ok) return;
    setResetting(true);
    try {
      await api.post('/v1/app/reset');
      await setCachedBalance({ ...bal!, balance: 0, today_deposits: 0, today_coins: 0, month_deposits: 0, recent_coins: [] });
      refreshBal();
      sweet.successModal('Jar Emptied', `\u20B1${balance.toLocaleString()} withdrawn.\nBalance is now \u20B1 0.00`);
    } catch (e: any) {
      const msg = e?.status === 409 ? 'A reset is already pending.'
        : e?.status === 429 ? 'Too many attempts. Wait a minute.'
        : 'Failed to empty jar.';
      sweet.errorModal('Failed', msg);
    } finally { setResetting(false); }
  };

  const handleUnpair = async () => {
    const ok = await sweet.confirmDestructive('Unpair?', 'Jar keeps everything. You\'ll need a new code.', 'Unpair', 'Cancel');
    if (!ok) return;
    setUnpairing(true);
    try {
      await api.delete('/v1/app/unpair');
    } catch {
      // Token invalid — fall back to phone_id unpair
      try {
        const phoneId = await getPhoneId();
        await api.post('/v1/unpair', { phone_id: phoneId });
      } catch { /* best effort */ }
    }
    disconnectEcho(); await clearAppToken(); notifyAuthChanged();
    setUnpairing(false);
  };

  const online = device?.is_online ?? false;
  const displayName = device?.full_name || device?.name || 'TibuWise';
  const bottomPadding = BOTTOM_BAR_HEIGHT + insets.bottom + 4;

  if (balLoading && !bal) {
    return <ProfileSkeleton paddingTop={insets.top + 12} />;
  }

  return (
    <View style={s.flex}>
      <ScrollView
        style={s.flex}
        contentContainerStyle={{ paddingBottom: bottomPadding }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Blue gradient profile header ── */}
        <LinearGradient
          colors={['#208AEF', '#1565C0', '#0D47A1']}
          style={[s.header, { paddingTop: insets.top + 12 }]}
        >
          {/* Avatar + name */}
          <View style={s.profileRow}>
            <Pressable onPress={pickAvatar} style={s.avatarWrap}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={s.avatarImg} />
              ) : (
                <View style={s.avatarPlaceholder}>
                  <ThemedText style={{ fontSize: 24 }}>{'\uD83E\uDED9'}</ThemedText>
                </View>
              )}
              {uploadingAvatar ? (
                <View style={s.avatarOverlay}>
                  <ActivityIndicator size="small" color="#FFF" />
                </View>
              ) : (
                <View style={s.avatarBadge}>
                  <Feather name="camera" size={10} color="#FFF" />
                </View>
              )}
            </Pressable>
            <View style={{ flex: 1 }}>
              <ThemedText style={s.profileName}>{displayName}</ThemedText>
              <View style={s.profileStatusRow}>
                <View style={[s.statusDot, { backgroundColor: online ? '#10B981' : '#F59E0B' }]} />
                <ThemedText style={s.profileStatus}>
                  {online ? `Connected${device?.wifi_ssid ? ` \u00B7 ${device.wifi_ssid}` : ''}` : 'Offline'}
                </ThemedText>
              </View>
            </View>
            <Pressable onPress={startEdit} hitSlop={12} style={s.editBtn}>
              <Feather name="edit-2" size={14} color="rgba(255,255,255,0.7)" />
            </Pressable>
          </View>

          {/* Stats row */}
          <View style={s.statsRow}>
            <View style={s.statItem}>
              <ThemedText style={s.statVal}>{`\u20B1 ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</ThemedText>
              <ThemedText style={s.statLbl}>Balance</ThemedText>
            </View>
            <View style={s.statDiv} />
            <View style={s.statItem}>
              <ThemedText style={s.statVal}>{lvl ? `Lv.${lvl.level}` : '--'}</ThemedText>
              <ThemedText style={s.statLbl}>{lvl?.title ?? 'Level'}</ThemedText>
            </View>
            <View style={s.statDiv} />
            <View style={s.statItem}>
              <ThemedText style={s.statVal}>{strk ? `${strk.current}` : '0'}</ThemedText>
              <ThemedText style={s.statLbl}>Streak</ThemedText>
            </View>
          </View>
        </LinearGradient>

        {/* Edit profile bottom sheet rendered outside ScrollView below */}

        <View style={s.body}>
          {/* ── Empty jar button ── */}
          <Pressable onPress={handleEmptyReset} disabled={resetting}>
            <LinearGradient colors={['#208AEF', '#1565C0']} style={s.emptyBtn}>
              {resetting ? <ActivityIndicator color="#FFF" /> : (
                <>
                  <Feather name="download" size={18} color="#FFF" />
                  <ThemedText style={s.emptyTxt}>Empty the jar</ThemedText>
                </>
              )}
            </LinearGradient>
          </Pressable>

          {/* ── Badges ── */}
          <View style={s.sectionHead}>
            <ThemedText style={s.sectionTitle}>Badges</ThemedText>
            <ThemedText style={s.sectionSub}>{`${earned.size}/${ALL_BADGE_KEYS.length}`}</ThemedText>
          </View>
          <View style={[s.card, Shadow.sm]}>
            <View style={s.badgeGrid}>
              {ALL_BADGE_KEYS.map((key) => {
                const meta = BADGE_META[key];
                const unlocked = earned.has(key);
                return (
                  <View key={key} style={s.badgeItem}>
                    <View style={s.badgeRingWrap}>
                      <Svg width={BADGE_RING_SIZE} height={BADGE_RING_SIZE} style={{ position: 'absolute' }}>
                        <Circle
                          cx={BADGE_RING_SIZE / 2} cy={BADGE_RING_SIZE / 2} r={BADGE_RING_R}
                          stroke={unlocked ? meta.colors[0] : '#E5E7EB'}
                          strokeWidth={BADGE_RING_STROKE} fill="none"
                          opacity={unlocked ? 1 : 0.4}
                        />
                      </Svg>
                      {unlocked ? (
                        <LinearGradient colors={meta.colors} style={s.badgeInner}>
                          <Feather name={meta.icon} size={18} color="#FFF" />
                        </LinearGradient>
                      ) : (
                        <View style={[s.badgeInner, { backgroundColor: '#F3F4F6' }]}>
                          <Feather name="lock" size={14} color="#D1D5DB" />
                        </View>
                      )}
                    </View>
                    <ThemedText numberOfLines={1} style={[s.badgeLabel, { color: unlocked ? t.text : '#C0C0C0' }]}>
                      {unlocked ? meta.label : meta.hint}
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          </View>

          {/* ── Manage ── */}
          <View style={s.sectionHead}>
            <ThemedText style={s.sectionTitle}>Manage</ThemedText>
          </View>
          <View style={[s.card, Shadow.sm]}>
            <ActionRow icon="log-out" title="Unpair this phone" sub="Jar keeps its data" onPress={handleUnpair} loading={unpairing} danger />
            <Divider />
            <ActionRow
              icon="info" title="Version"
              right={<ThemedText style={{ fontSize: 13, color: '#9CA3AF', fontFamily: NS }}>1.0.0</ThemedText>}
            />
          </View>
        </View>
      </ScrollView>

      {/* ── Edit profile bottom sheet ── */}
      <Modal visible={editing} transparent animationType="slide" onRequestClose={() => setEditing(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.sheetKeyboardFull}>
          <Pressable style={s.sheetOverlay} onPress={() => setEditing(false)}>
            <Pressable style={s.sheetCard} onPress={() => {}}>
              {/* Handle bar */}
              <View style={s.sheetHandle} />

              <ThemedText style={{ fontFamily: NB, fontSize: 18, color: '#1F2937', textAlign: 'center' }}>
                Edit Profile
              </ThemedText>

              {/* Avatar in sheet */}
              <Pressable onPress={pickAvatar} style={s.sheetAvatarWrap}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={s.sheetAvatarImg} />
                ) : (
                  <View style={s.sheetAvatarPlaceholder}>
                    <ThemedText style={{ fontSize: 32 }}>{'\uD83E\uDED9'}</ThemedText>
                  </View>
                )}
                {uploadingAvatar ? (
                  <View style={[s.sheetAvatarOverlay]}>
                    <ActivityIndicator size="small" color="#FFF" />
                  </View>
                ) : (
                  <View style={s.sheetCameraBadge}>
                    <Feather name="camera" size={12} color="#FFF" />
                  </View>
                )}
              </Pressable>
              <ThemedText style={{ fontSize: 11, color: '#9CA3AF', fontFamily: NR, textAlign: 'center' }}>
                Tap to change photo
              </ThemedText>

              {/* Full name field */}
              <View style={{ width: '100%', marginTop: 12 }}>
                <ThemedText style={s.fieldLabel}>Full Name</ThemedText>
                <TextInput
                  style={[s.input, { color: t.text, backgroundColor: '#F3F4F6' }]}
                  value={editFullName} onChangeText={setEditFullName}
                  placeholder="e.g. Juan Dela Cruz" placeholderTextColor="#9CA3AF"
                  autoFocus
                />
              </View>

              {/* Preview */}
              {editFullName.trim().length >= 2 ? (
                <View style={s.previewRow}>
                  <Feather name="monitor" size={14} color="#9CA3AF" />
                  <ThemedText style={{ fontSize: 12, color: '#6B7280', fontFamily: NR }}>
                    {`LCD will show: "${deriveDisplayName(editFullName)} TibuWise"`}
                  </ThemedText>
                </View>
              ) : null}

              {/* Buttons */}
              <View style={{ flexDirection: 'row', gap: 10, width: '100%', marginTop: 16 }}>
                <Pressable style={[s.btn, { backgroundColor: '#F3F4F6', flex: 1 }]} onPress={() => setEditing(false)}>
                  <ThemedText style={{ fontFamily: NS, fontSize: 15, color: '#374151' }}>Cancel</ThemedText>
                </Pressable>
                <Pressable
                  style={[s.btn, { backgroundColor: '#208AEF', flex: 1 }]}
                  onPress={saveProfile} disabled={savingProfile}
                >
                  {savingProfile ? <ActivityIndicator size="small" color="#FFF" /> : (
                    <ThemedText style={{ fontFamily: NS, fontSize: 15, color: '#FFF' }}>Save</ThemedText>
                  )}
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#F0F2F9' },

  // ── Header ──
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },

  // ── Avatar ──
  avatarWrap: { position: 'relative' },
  avatarImg: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  avatarPlaceholder: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)',
  },
  avatarOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarBadge: {
    position: 'absolute', bottom: -2, right: -2,
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: '#208AEF', borderWidth: 2, borderColor: '#1565C0',
    alignItems: 'center', justifyContent: 'center',
  },

  profileName: { color: '#FFF', fontSize: 18, fontFamily: NB },
  profileStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  profileStatus: { color: 'rgba(255,255,255,0.65)', fontSize: 12, fontFamily: NS },
  editBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },

  statsRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14, marginTop: 16, paddingVertical: 12, paddingHorizontal: 8,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 2 },
  statVal: { color: '#FFF', fontSize: 15, fontFamily: NB, fontVariant: ['tabular-nums'] },
  statLbl: { color: 'rgba(255,255,255,0.55)', fontSize: 10, fontFamily: NS },
  statDiv: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.15)' },

  // ── Body ──
  body: { padding: 16, gap: 12 },

  card: { backgroundColor: '#FFFFFF', borderRadius: Radius.lg, overflow: 'hidden' },

  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  sectionTitle: { fontSize: 15, fontFamily: NS, color: '#374151' },
  sectionSub: { fontSize: 12, fontFamily: NS, color: '#9CA3AF' },

  // ── Edit profile ──
  fieldLabel: { fontSize: 12, fontFamily: NS, color: '#6B7280', marginBottom: 4 },

  // ── Empty button ──
  emptyBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, paddingVertical: 14, borderRadius: Radius.lg,
  },
  emptyTxt: { color: '#FFF', fontSize: 15, fontFamily: NB2 },

  // ── Action rows ──
  actionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, gap: 10 },
  actionIco: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  actionTitle: { fontSize: 14, fontFamily: NS, color: '#1F2937' },
  actionSub: { fontSize: 11, fontFamily: NR, color: '#9CA3AF', marginTop: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#F0F0F0', marginLeft: 56 },

  // ── Badges ──
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 10, gap: 4 },
  badgeItem: { alignItems: 'center', width: '19%', gap: 4, paddingVertical: 6, flexGrow: 1 },
  badgeRingWrap: { width: BADGE_RING_SIZE, height: BADGE_RING_SIZE, alignItems: 'center', justifyContent: 'center' },
  badgeInner: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  badgeLabel: { fontSize: 8, fontFamily: NS, textAlign: 'center', lineHeight: 11 },

  // ── Inputs ──
  input: { borderRadius: 10, padding: 12, fontSize: 14, fontFamily: NS },
  btn: { padding: 12, borderRadius: 14, alignItems: 'center' },

  // ── Bottom sheet ──
  sheetKeyboardFull: { flex: 1 },
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheetCard: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 24, paddingBottom: 36, paddingTop: 12,
    alignItems: 'center',
  },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#D1D5DB', marginBottom: 16 },

  sheetAvatarWrap: { marginTop: 8, marginBottom: 4 },
  sheetAvatarImg: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: '#E5E7EB' },
  sheetAvatarPlaceholder: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#F3F4F6',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: '#E5E7EB',
  },
  sheetAvatarOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 36, backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center', justifyContent: 'center',
  },
  sheetCameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#208AEF', borderWidth: 2, borderColor: '#FFF',
    alignItems: 'center', justifyContent: 'center',
  },

  previewRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#F9FAFB', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 8,
    marginTop: 8, width: '100%',
  },
});
