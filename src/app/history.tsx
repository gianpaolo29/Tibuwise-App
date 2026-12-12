import { useState, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';

import { CoinRow } from '@/components/coin-row';
import { ThemedText } from '@/components/themed-text';
import { HistorySkeleton } from '@/components/skeleton';
import { BOTTOM_BAR_HEIGHT } from '@/components/custom-tab-bar';
import { useCoins } from '@/hooks/use-coins';
import { useBalance } from '@/hooks/use-balance';
import type { CoinData } from '@/lib/storage';

const NS = 'Nunito-SemiBold';
const NR = 'Nunito-Regular';

type PeriodFilter = 'all' | 'week' | 'month';

const PERIOD_FILTERS: { label: string; value: PeriodFilter; icon: keyof typeof Feather.glyphMap }[] = [
  { label: 'Date', value: 'all', icon: 'calendar' },
  { label: 'This Week', value: 'week', icon: 'clock' },
  { label: 'This Month', value: 'month', icon: 'bar-chart-2' },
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
  const insets = useSafeAreaInsets();
  const { data: balData } = useBalance();
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [search, setSearch] = useState('');

  const from = period === 'week' ? startOfWeek() : period === 'month' ? startOfMonth() : undefined;
  const { coins, loading, loadMore, refresh, hasMore } = useCoins({ from });

  const filteredCoins = useMemo(() => {
    if (!search.trim()) return coins;
    const q = search.trim().toLowerCase();
    return coins.filter((c) =>
      `deposit ₱${c.denomination}`.toLowerCase().includes(q) ||
      c.denomination.toString().includes(q)
    );
  }, [coins, search]);

  const items = useMemo(() => groupCoins(filteredCoins), [filteredCoins]);
  const balance = balData?.balance ?? 0;

  if (loading && coins.length === 0) {
    return <HistorySkeleton paddingTop={insets.top + 8} />;
  }

  return (
    <View style={s.flex}>
      {/* Header */}
      <View style={[s.headerBg, { paddingTop: insets.top + 8 }]}>
        <View style={s.headerRow}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Feather name="arrow-left" size={20} color="#1F2937" />
          </Pressable>
          <View style={s.headerCenter}>
            <ThemedText style={s.headerTitle}>Transaction History</ThemedText>
            <ThemedText style={s.headerBal}>
              {`\u20B1${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </ThemedText>
          </View>
          <View style={{ width: 20 }} />
        </View>

        {/* Search */}
        <View style={s.searchWrap}>
          <Feather name="search" size={15} color="#9CA3AF" />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search"
            placeholderTextColor="#9CA3AF"
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Feather name="x" size={14} color="#9CA3AF" />
            </Pressable>
          ) : null}
        </View>

        {/* Filter chips */}
        <View style={s.filterRow}>
          {PERIOD_FILTERS.map((f) => {
            const active = period === f.value;
            return (
              <Pressable key={f.value} onPress={() => setPeriod(f.value)}
                style={[s.filterChip, active && s.filterChipActive]}>
                <Feather name={f.icon} size={12} color={active ? '#1F2937' : '#9CA3AF'} />
                <ThemedText style={[s.filterTxt, active && s.filterTxtActive]}>{f.label}</ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Transaction list */}
      <FlatList
        data={items}
        keyExtractor={(item, i) => item.type === 'header' ? `h-${i}` : `c-${item.coin.id}`}
        renderItem={({ item }) => {
          if (item.type === 'header') {
            return (
              <View style={s.dayHead}>
                <ThemedText style={s.dayTitle}>{item.title}</ThemedText>
                <ThemedText style={s.daySub}>{`\u20B1${item.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</ThemedText>
              </View>
            );
          }
          return (
            <View style={s.txRow}>
              <CoinRow denomination={item.coin.denomination} depositedAt={item.coin.deposited_at} />
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={s.separator} />}
        contentContainerStyle={[s.list, { paddingBottom: BOTTOM_BAR_HEIGHT + insets.bottom + 4 }]}
        onEndReached={hasMore ? loadMore : undefined}
        onEndReachedThreshold={0.3}
        onRefresh={refresh}
        refreshing={loading}
        ListEmptyComponent={
          <View style={s.empty}>
            <ThemedText style={{ fontSize: 36 }}>{'\uD83E\uDED9'}</ThemedText>
            <ThemedText style={{ color: '#9CA3AF', fontFamily: NS, fontSize: 13 }}>No transactions yet</ThemedText>
            <Pressable onPress={() => router.back()}>
              <ThemedText style={{ color: '#208AEF', fontFamily: NS, fontSize: 13 }}>Go back</ThemedText>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#F8F9FB' },

  // ── Header ──
  headerBg: { backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F0F0F0' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 15, fontFamily: NS, color: '#1F2937' },
  headerBal: { fontSize: 12, fontFamily: NR, color: '#9CA3AF', marginTop: 1 },

  // ── Search ──
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F3F4F6', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 13, fontFamily: NR, color: '#1F2937', padding: 0 },

  // ── Filters ──
  filterRow: { flexDirection: 'row', gap: 6 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB',
  },
  filterChipActive: { borderColor: '#1F2937', backgroundColor: '#F9FAFB' },
  filterTxt: { fontSize: 11, fontFamily: NS, color: '#9CA3AF' },
  filterTxtActive: { color: '#1F2937' },

  // ── List ──
  list: { paddingHorizontal: 16 },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, paddingBottom: 6 },
  dayTitle: { fontSize: 12, fontFamily: NS, color: '#6B7280' },
  daySub: { fontSize: 12, fontFamily: NS, color: '#6B7280', fontVariant: ['tabular-nums'] },
  txRow: { backgroundColor: '#FFFFFF', paddingHorizontal: 12, borderRadius: 0 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: '#F0F0F0', marginLeft: 54 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48 },
});
