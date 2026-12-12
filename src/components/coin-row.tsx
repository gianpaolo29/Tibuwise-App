import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';

type Props = { denomination: number; depositedAt: string };

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
}

export function CoinRow({ denomination, depositedAt }: Props) {
  return (
    <View style={s.row}>
      <View style={s.icon}>
        <Feather name="repeat" size={14} color="#6B7280" />
      </View>
      <View style={s.mid}>
        <ThemedText style={s.label}>Deposit</ThemedText>
        <ThemedText style={s.time}>{formatTime(depositedAt)}</ThemedText>
      </View>
      <ThemedText style={s.amt}>{`+\u20B1${denomination}.00`}</ThemedText>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  icon: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' },
  mid: { flex: 1, marginLeft: 10, gap: 1 },
  label: { fontSize: 13, fontFamily: 'Nunito-SemiBold', color: '#1F2937' },
  time: { fontSize: 11, color: '#9CA3AF', fontFamily: 'Nunito-Regular' },
  amt: { color: '#1F2937', fontSize: 13, fontFamily: 'Nunito-SemiBold', fontVariant: ['tabular-nums'] },
});
