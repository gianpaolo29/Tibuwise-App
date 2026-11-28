import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { DENOM } from '@/constants/denominations';

type Props = { denomination: number; depositedAt: string };

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
}

export function CoinRow({ denomination, depositedAt }: Props) {
  const d = DENOM[denomination as keyof typeof DENOM] ?? DENOM[1];

  return (
    <View style={s.row}>
      <View style={[s.chip, { backgroundColor: d.bg }]}>
        <ThemedText style={[s.chipTxt, { color: d.text }]}>{d.label}</ThemedText>
      </View>
      <View style={s.mid}>
        <ThemedText style={s.label}>{`₱${denomination} coin`}</ThemedText>
        <ThemedText style={s.time}>{formatTime(depositedAt)}</ThemedText>
      </View>
      <ThemedText style={s.amt}>{`+₱${denomination}`}</ThemedText>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, minWidth: 44, alignItems: 'center' },
  chipTxt: { fontSize: 13, fontWeight: '700', fontFamily: 'Nunito-Bold', fontVariant: ['tabular-nums'] },
  mid: { flex: 1, marginLeft: 12, gap: 1 },
  label: { fontSize: 14, fontWeight: '600', fontFamily: 'Nunito-SemiBold', color: '#0F1629' },
  time: { fontSize: 12, color: '#6E7491' },
  amt: { color: '#10B981', fontWeight: '700', fontSize: 15, fontFamily: 'Nunito-Bold', fontVariant: ['tabular-nums'] },
});
