import { useState, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';

import { CoinRow } from '@/components/coin-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BOTTOM_BAR_HEIGHT } from '@/components/custom-tab-bar';
import { DENOM } from '@/constants/denominations';
import { useTheme } from '@/hooks/use-theme';
import { useCoins } from '@/hooks/use-coins';
import type { CoinData } from '@/lib/storage';

type DenomFilter = number | undefined;
type PeriodFilter = 'all' | 'week' | 'month';

const DENOM_FILTERS: { label: string; value: DenomFilter }[] = [
  { label: 'All', value: undefined },
  { label: '₱1', value: 1 },
  { label: '₱5', value: 5 },
  { label: '₱10', value: 10 },
  { label: '₱20', value: 20 },
];

function startOfWeek(): string {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function startOfMonth(): string {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

type ListItem = { type: 'header'; title: string; subtotal: number } | { type: 'coin'; coin: CoinData };

function groupCoins(coins: CoinData[]): ListItem[] {
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const groups = new Map<string, CoinData[]>();

  for (const c of coins) {
    const key = new Date(c.deposited_at).toDateString();
    const arr = groups.get(key);
    if (arr) arr.push(c); else groups.set(key, [c]);
  }

  const items: ListItem[] = [];
  for (const [dateStr, data] of groups) {
    let title: string;
    if (dateStr === today) title = 'Today';
    else if (dateStr === yesterday) title = 'Yesterday';
    else title = new Date(dateStr).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    items.push({ type: 'header', title, subtotal: data.reduce((s, c) => s + c.denomination, 0) });
    for (const c of data) items.push({ type: 'coin', coin: c });
  }
  return items;
}

export default function HistoryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [denomFilter, setDenomFilter] = useState<DenomFilter>(undefined);
  const [period, setPeriod] = useState<PeriodFilter>('all');

  const from = period === 'week' ? startOfWeek() : period === 'month' ? startOfMonth() : undefined;
  const { coins, loading, loadMore, refresh, hasMore } = useCoins({
    denomination: denomFilter,
    from,
  });

  const items = useMemo(() => groupCoins(coins), [coins]);
  const totalAmount = coins.reduce((s, c) => s + c.denomination, 0);
  const totalCoins = coins.length;

  const denomColor = (v: DenomFilter) => DENOM[v as keyof typeof DENOM];

  return (
    <ThemedView style={s.flex}>
      <SafeAreaView style={s.flex} edges={['top']}>
        {/* Header */}
        <View style={s.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Feather name="arrow-left" size={24} color={theme.text} />
          </Pressable>
          <ThemedText type="subtitle">History</ThemedText>
          <View style={{ width: 24 }} />
        </View>

        {/* Summary */}
        <View style={s.summary}>
          <ThemedText type="sectionTitle" style={{ fontVariant: ['tabular-nums'] }}>
            ₱{totalAmount.toLocaleString()}
          </ThemedText>
          <ThemedText themeColor="textSecondary" type="small"> · {totalCoins} coin{totalCoins !== 1 ? 's' : ''}</ThemedText>
        </View>

        {/* Period filters */}
        <View style={s.filterRow}>
          {(['all', 'week', 'month'] as PeriodFilter[]).map((p) => (
            <Pressable key={p} onPress={() => setPeriod(p)}
              style={[s.periodChip, { backgroundColor: period === p ? theme.accent : theme.backgroundElement }]}>
              <ThemedText type="smallBold" style={{ color: period === p ? '#FFF' : theme.text }}>
                {p === 'all' ? 'All time' : p === 'week' ? 'This week' : 'This month'}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {/* Denomination filters */}
        <View style={s.filterRow}>
          {DENOM_FILTERS.map((f) => {
            const active = denomFilter === f.value;
            const dc = f.value ? denomColor(f.value) : null;
            return (
              <Pressable key={f.label} onPress={() => setDenomFilter(f.value)}
                style={[
                  s.denomChip,
                  { backgroundColor: active ? (dc?.bg ?? theme.accent) : theme.backgroundElement,
                    borderColor: active ? (dc?.text ?? theme.accent) : 'transparent', borderWidth: active ? 1.5 : 0 },
                ]}>
                <ThemedText type="smallBold" style={{ color: active ? (dc?.text ?? '#FFF') : theme.textSecondary }}>
                  {f.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {/* List */}
        <FlatList
          data={items}
          keyExtractor={(item, i) => item.type === 'header' ? `h-${i}` : `c-${item.coin.id}`}
          renderItem={({ item }) => {
            if (item.type === 'header') {
              return (
                <View style={s.dayHead}>
                  <ThemedText type="smallBold">{item.title}</ThemedText>
                  <ThemedText type="smallBold" style={{ fontVariant: ['tabular-nums'] }}>₱{item.subtotal}</ThemedText>
                </View>
              );
            }
            return <CoinRow denomination={item.coin.denomination} depositedAt={item.coin.deposited_at} />;
          }}
          contentContainerStyle={[s.list, { paddingBottom: BOTTOM_BAR_HEIGHT + insets.bottom + 16 }]}
          onEndReached={hasMore ? loadMore : undefined}
          onEndReachedThreshold={0.3}
          onRefresh={refresh}
          refreshing={loading}
          ListEmptyComponent={
            <View style={s.empty}>
              <ThemedText themeColor="textSecondary">No coins yet</ThemedText>
              <Pressable onPress={() => router.back()}>
                <ThemedText style={{ color: theme.accent, fontWeight: '600' }}>Go back</ThemedText>
              </Pressable>
            </View>
          }
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  summary: { flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 16, marginBottom: 8 },
  filterRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, marginBottom: 6 },
  periodChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  denomChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  list: { paddingHorizontal: 16 },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 4 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48 },
});
