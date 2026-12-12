import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { ThemedText } from '@/components/themed-text';
import { api } from '@/lib/api';
import { sweet } from '@/lib/alert';
import { setAppToken, setDeviceId, getPhoneId } from '@/lib/storage';
import { notifyAuthChanged } from '@/lib/auth-state';

const NB = 'Nunito-ExtraBold';
const NB2 = 'Nunito-Bold';
const NS = 'Nunito-SemiBold';
const NR = 'Nunito-Regular';
const CODE_LENGTH = 6;

type InputRef = { focus: () => void } | null;

export default function PairScreen() {
  const insets = useSafeAreaInsets();
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputs = useRef<InputRef[]>([]);

  const code = digits.join('');
  const isReady = code.length === CODE_LENGTH;

  const handleDigit = (text: string, index: number) => {
    const digit = text.replace(/[^0-9]/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    setError('');

    if (digit && index < CODE_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleBackspace = (index: number) => {
    if (!digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputs.current[index - 1]?.focus();
    }
  };

  const handlePair = async () => {
    if (!isReady || loading) return;
    setLoading(true);
    setError('');
    try {
      const phoneId = await getPhoneId();
      const res = await api.post<{ token: string; device_id: number; device_name: string }>('/v1/pair', { code, phone_id: phoneId });
      if (!res.token || typeof res.token !== 'string' || res.token.length < 10) {
        throw new Error('Invalid response from server.');
      }
      await setAppToken(res.token);
      if (res.device_id) await setDeviceId(res.device_id);
      sweet.successModal('Paired!', 'Your jar is now connected.');
      notifyAuthChanged();
    } catch (e: any) {
      setError(e?.message || 'Invalid or expired code. Check the jar screen.');
      setDigits(Array(CODE_LENGTH).fill(''));
      inputs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={s.flex}>
      {/* Blue header */}
      <LinearGradient
        colors={['#208AEF', '#1565C0', '#0D47A1']}
        style={[s.header, { paddingTop: insets.top + 24 }]}
      >
        <View style={s.iconRing}>
          <View style={s.iconInner}>
            <Feather name="link" size={32} color="#208AEF" />
          </View>
        </View>
        <ThemedText style={s.headerTitle}>Pair your jar</ThemedText>
        <ThemedText style={s.headerSub}>
          {'Enter the 6-digit code shown\non your jar\u2019s screen'}
        </ThemedText>
      </LinearGradient>

      {/* Body */}
      <View style={s.body}>
        {/* Code input */}
        <View style={s.codeSection}>
          <ThemedText style={s.codeLabel}>Pairing Code</ThemedText>
          <View style={s.codeRow}>
            {digits.map((d, i) => (
              <TextInput
                key={i}
                ref={(r: InputRef) => { inputs.current[i] = r; }}
                style={[
                  s.codeBox,
                  d ? s.codeBoxFilled : null,
                  error ? s.codeBoxError : null,
                ]}
                value={d}
                onChangeText={(t) => handleDigit(t, i)}
                onKeyPress={(e) => { if (e.nativeEvent.key === 'Backspace') handleBackspace(i); }}
                keyboardType="number-pad"
                maxLength={1}
                textContentType="oneTimeCode"
                selectTextOnFocus
              />
            ))}
          </View>

          {error ? (
            <View style={s.errorRow}>
              <Feather name="alert-circle" size={14} color="#EF4444" />
              <ThemedText style={s.errorText}>{error}</ThemedText>
            </View>
          ) : null}
        </View>

        {/* Help section */}
        <View style={s.helpCard}>
          <View style={s.helpRow}>
            <View style={s.helpIcon}>
              <Feather name="help-circle" size={16} color="#208AEF" />
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText style={s.helpTitle}>{"Where\u2019s the code?"}</ThemedText>
              <ThemedText style={s.helpSub}>
                Hold the jar button for 5 seconds to display a new pairing code on the LCD screen.
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Steps */}
        <View style={s.stepsWrap}>
          <StepItem number="1" text="Press and hold the jar button" />
          <StepItem number="2" text="Wait for the 6-digit code" />
          <StepItem number="3" text="Enter the code above" />
        </View>
      </View>

      {/* Bottom */}
      <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable onPress={handlePair} disabled={!isReady || loading}>
          <LinearGradient
            colors={isReady ? ['#208AEF', '#1565C0'] : ['#E5E7EB', '#D1D5DB']}
            style={s.pairBtn}
          >
            {loading ? <ActivityIndicator color="#FFF" size="small" /> : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="link" size={18} color={isReady ? '#FFF' : '#9CA3AF'} />
                <ThemedText style={[s.pairBtnTxt, !isReady && { color: '#9CA3AF' }]}>
                  {loading ? 'Pairing...' : 'Pair Device'}
                </ThemedText>
              </View>
            )}
          </LinearGradient>
        </Pressable>
        <ThemedText style={s.disclaimer}>
          No account needed. The code links this phone to one jar.
        </ThemedText>
      </View>
    </View>
  );
}

function StepItem({ number, text }: { number: string; text: string }) {
  return (
    <View style={s.stepRow}>
      <View style={s.stepBadge}>
        <ThemedText style={s.stepNum}>{number}</ThemedText>
      </View>
      <ThemedText style={s.stepText}>{text}</ThemedText>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#F8F9FB' },

  // Header
  header: {
    alignItems: 'center', paddingBottom: 28,
    borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
    gap: 10,
  },
  iconRing: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  iconInner: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#FFF',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 24, fontFamily: NB, color: '#FFF' },
  headerSub: { fontSize: 13, fontFamily: NR, color: 'rgba(255,255,255,0.7)', textAlign: 'center', lineHeight: 20 },

  // Body
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 24, gap: 20 },

  // Code input
  codeSection: { alignItems: 'center', gap: 12 },
  codeLabel: { fontSize: 12, fontFamily: NS, color: '#6B7280', letterSpacing: 0.5 },
  codeRow: { flexDirection: 'row', gap: 10 },
  codeBox: {
    width: 48, height: 58, borderRadius: 14, borderWidth: 1.5, borderColor: '#E5E7EB',
    backgroundColor: '#FFF', textAlign: 'center',
    fontSize: 24, fontFamily: NB, color: '#1F2937',
    fontVariant: ['tabular-nums'],
  },
  codeBoxFilled: { borderColor: '#208AEF', backgroundColor: '#FAFCFF' },
  codeBoxError: { borderColor: '#EF4444', backgroundColor: '#FEF2F2' },

  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  errorText: { fontSize: 12, fontFamily: NR, color: '#EF4444' },

  // Help card
  helpCard: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 14,
  },
  helpRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  helpIcon: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center',
  },
  helpTitle: { fontSize: 13, fontFamily: NS, color: '#1F2937' },
  helpSub: { fontSize: 11, fontFamily: NR, color: '#9CA3AF', lineHeight: 16, marginTop: 2 },

  // Steps
  stepsWrap: { gap: 10 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBadge: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center',
  },
  stepNum: { fontSize: 12, fontFamily: NB2, color: '#208AEF' },
  stepText: { fontSize: 13, fontFamily: NR, color: '#6B7280' },

  // Bottom
  bottom: {
    paddingHorizontal: 24, paddingTop: 12,
    backgroundColor: '#F8F9FB',
  },
  pairBtn: { paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  pairBtnTxt: { fontSize: 16, fontFamily: NB2, color: '#FFF' },
  disclaimer: { fontSize: 11, fontFamily: NR, color: '#9CA3AF', textAlign: 'center', marginTop: 10 },
});
