import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { api } from '@/lib/api';
import { sweet } from '@/lib/alert';
import { setAppToken } from '@/lib/storage';
import { notifyAuthChanged } from '@/lib/auth-state';

const CODE_LENGTH = 6;

type InputRef = { focus: () => void } | null;
type Step = 'code' | 'name';

export default function PairScreen() {
  const theme = useTheme();
  const [step, setStep] = useState<Step>('code');
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [jarName, setJarName] = useState('');
  const [savingName, setSavingName] = useState(false);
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
      const res = await api.post<{ token: string; device_name: string }>('/v1/pair', { code });
      if (!res.token || typeof res.token !== 'string' || res.token.length < 10) {
        throw new Error('Invalid response from server.');
      }
      await setAppToken(res.token);
      setStep('name');
    } catch (e) {
      setError('Invalid or expired code. Check the jar screen.');
      setDigits(Array(CODE_LENGTH).fill(''));
      inputs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleSaveName = async () => {
    const name = jarName.trim();
    if (name.length > 0) {
      setSavingName(true);
      try {
        await api.put('/v1/app/device', { name });
      } catch {}
      setSavingName(false);
    }
    sweet.success('All set!', name ? `"${name}" is ready.` : 'Your jar is ready.');
    notifyAuthChanged();
  };

  if (step === 'name') {
    return (
      <ThemedView style={s.flex}>
        <SafeAreaView style={s.safe}>
          <View style={s.content}>
            <View style={[s.jarCircle, { backgroundColor: theme.primaryLight }]}>
              <ThemedText style={{ fontSize: 48 }}>🫙</ThemedText>
            </View>

            <ThemedText type="title" style={{ textAlign: 'center' }}>Name your jar</ThemedText>
            <ThemedText themeColor="textSecondary" style={{ textAlign: 'center', lineHeight: 20 }}>
              Give it a name that shows{'\n'}on the jar's screen.
            </ThemedText>

            <TextInput
              style={[s.nameInput, { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: jarName ? theme.accent : theme.border }]}
              value={jarName}
              onChangeText={setJarName}
              placeholder="e.g. Ipon ni Gian"
              placeholderTextColor={theme.textSecondary}
              maxLength={16}
              autoFocus
            />

            <Pressable onPress={handleSaveName} disabled={savingName}
              style={[s.pairBtn, { backgroundColor: theme.accent }]}>
              <ThemedText style={{ color: '#FFF', fontWeight: '600', fontSize: 16 }}>
                {savingName ? 'Saving…' : jarName.trim() ? 'Save' : 'Skip'}
              </ThemedText>
            </Pressable>
          </View>

          <ThemedText themeColor="textSecondary" type="small" style={{ textAlign: 'center', paddingBottom: 20 }}>
            You can change this later in Settings.
          </ThemedText>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={s.flex}>
      <SafeAreaView style={s.safe}>
        <View style={s.content}>
          {/* Illustration */}
          <View style={[s.jarCircle, { backgroundColor: theme.primaryLight }]}>
            <ThemedText style={{ fontSize: 48 }}>🫙</ThemedText>
          </View>

          <ThemedText type="title" style={{ textAlign: 'center' }}>Pair your jar</ThemedText>
          <ThemedText themeColor="textSecondary" style={{ textAlign: 'center', lineHeight: 20 }}>
            Enter the 6-digit code shown{'\n'}on your jar's screen.
          </ThemedText>

          {/* Code boxes */}
          <View style={s.codeRow}>
            {digits.map((d, i) => (
              <TextInput
                key={i}
                ref={(r: InputRef) => { inputs.current[i] = r; }}
                style={[
                  s.codeBox,
                  { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: d ? theme.accent : theme.border },
                  error ? { borderColor: theme.danger } : null,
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
            <ThemedText style={{ color: theme.danger, fontSize: 13, textAlign: 'center' }}>{error}</ThemedText>
          ) : null}

          {/* Pair button */}
          <Pressable onPress={handlePair} disabled={!isReady || loading}
            style={[s.pairBtn, { backgroundColor: isReady ? theme.accent : theme.backgroundSelected }]}>
            <ThemedText style={{ color: isReady ? '#FFF' : theme.textSecondary, fontWeight: '600', fontSize: 16 }}>
              {loading ? 'Pairing…' : 'Pair'}
            </ThemedText>
          </Pressable>

          {/* Help */}
          <Pressable>
            <ThemedText style={{ color: theme.accent, fontSize: 13, fontWeight: '500' }}>
              Where's the code?
            </ThemedText>
          </Pressable>
          <ThemedText themeColor="textSecondary" type="small" style={{ textAlign: 'center', marginTop: 4 }}>
            Hold the jar's button for 5 seconds{'\n'}to show a new pairing code.
          </ThemedText>
        </View>

        <ThemedText themeColor="textSecondary" type="small" style={{ textAlign: 'center', paddingBottom: 20 }}>
          No account needed. The code links{'\n'}this phone to one jar.
        </ThemedText>
      </SafeAreaView>
    </ThemedView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, justifyContent: 'space-between' },
  content: { alignItems: 'center', gap: 16, paddingHorizontal: 32, paddingTop: 60 },
  jarCircle: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  codeRow: { flexDirection: 'row', gap: 8, marginVertical: 8 },
  codeBox: {
    width: 46, height: 56, borderRadius: 12, borderWidth: 2,
    textAlign: 'center', fontSize: 24, fontWeight: '700', fontVariant: ['tabular-nums'],
  },
  pairBtn: { width: '100%', padding: 16, borderRadius: 14, alignItems: 'center', marginTop: 8 },
  nameInput: {
    width: '100%', padding: 14, borderRadius: 12, borderWidth: 2,
    fontSize: 18, fontWeight: '600', textAlign: 'center', marginVertical: 8,
  },
});
