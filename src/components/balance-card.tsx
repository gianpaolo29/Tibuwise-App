import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { GoalProgressData } from '@/lib/storage';

type BalanceCardProps = {
  balance: number;
  activeGoal?: GoalProgressData | null;
  synced?: boolean;
  lastUpdated?: string;
  isOffline?: boolean;
};

export function BalanceCard({
  balance,
  activeGoal,
  synced = true,
  lastUpdated,
  isOffline,
}: BalanceCardProps) {
  const theme = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.cardDark }]}>
      <ThemedText type="label" style={{ color: theme.cardDarkSecondary }}>
        JAR BALANCE
      </ThemedText>

      <View style={styles.balanceRow}>
        <ThemedText style={styles.balanceText}>
          ₱{balance.toLocaleString()}
        </ThemedText>
        <View style={[styles.refreshButton, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
          <ThemedText style={{ color: theme.white, fontSize: 16 }}>↻</ThemedText>
        </View>
      </View>

      {activeGoal && (
        <View style={styles.goalRow}>
          <ThemedText style={{ color: theme.cardDarkSecondary, fontSize: 13 }}>
            {activeGoal.progress_percent.toFixed(0)}% of {activeGoal.goal.name}
          </ThemedText>
          <ThemedText style={{ color: theme.cardDarkSecondary, fontSize: 13 }}>
            ₱{activeGoal.remaining} to go
          </ThemedText>
        </View>
      )}

      {activeGoal && (
        <View style={styles.segmentBar}>
          {[25, 50, 75, 100].map((segment) => (
            <View
              key={segment}
              style={[
                styles.segment,
                {
                  backgroundColor:
                    activeGoal.progress_percent >= segment
                      ? '#C8A951'
                      : 'rgba(255,255,255,0.15)',
                },
              ]}
            />
          ))}
        </View>
      )}

      <View style={styles.statusRow}>
        {isOffline ? (
          <View style={[styles.statusBadge, { backgroundColor: '#D9A444' }]}>
            <ThemedText style={styles.statusText}>Jar offline</ThemedText>
          </View>
        ) : synced ? (
          <View style={[styles.statusBadge, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
            <ThemedText style={styles.statusText}>Synced</ThemedText>
          </View>
        ) : null}
        {lastUpdated && (
          <ThemedText style={{ color: theme.cardDarkSecondary, fontSize: 11 }}>
            Updated {lastUpdated}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceText: {
    fontSize: 42,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 48,
  },
  refreshButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.one,
  },
  segmentBar: {
    flexDirection: 'row',
    gap: 4,
    marginTop: Spacing.one,
  },
  segment: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
});
