import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { GoalProgressData } from '@/lib/storage';

type GoalProgressCardProps = {
  data: GoalProgressData;
  onPress?: () => void;
};

export function GoalProgressCard({ data, onPress }: GoalProgressCardProps) {
  const theme = useTheme();
  const { goal, progress_percent, remaining, projected_finish_date } = data;

  return (
    <Pressable onPress={onPress}>
      <ThemedView type="backgroundElement" style={styles.card}>
        <View style={styles.header}>
          <View style={[styles.goalIcon, { backgroundColor: theme.primaryLight }]}>
            <ThemedText style={{ color: theme.primary, fontSize: 16 }}>⚑</ThemedText>
          </View>
          <View style={styles.headerInfo}>
            <ThemedText type="label" style={{ color: theme.primary }}>
              ACTIVE GOAL
            </ThemedText>
            <ThemedText type="smallBold">{goal.name}</ThemedText>
            <ThemedText themeColor="textSecondary" type="small">
              Target ₱{goal.target_amount.toLocaleString()}
              {goal.deadline ? ` · by ${goal.deadline}` : ''}
            </ThemedText>
          </View>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <ThemedText style={styles.percentText}>
              {progress_percent.toFixed(0)}%
            </ThemedText>
            <ThemedText themeColor="textSecondary" type="small">
              ₱{remaining} to go
            </ThemedText>
          </View>

          <View style={styles.segmentBar}>
            {[25, 50, 75, 100].map((segment) => (
              <View
                key={segment}
                style={[
                  styles.segment,
                  {
                    backgroundColor:
                      progress_percent >= segment
                        ? theme.primary
                        : theme.backgroundSelected,
                  },
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.infoRow}>
          {projected_finish_date && (
            <View style={[styles.infoBadge, { backgroundColor: theme.primaryLight }]}>
              <ThemedText style={{ color: theme.primary, fontSize: 12 }}>
                Projected {projected_finish_date}
              </ThemedText>
            </View>
          )}
          <View style={[styles.infoBadge, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText themeColor="textSecondary" style={{ fontSize: 12 }}>
              About ₱45 a day
            </ThemedText>
          </View>
        </View>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'flex-start',
  },
  goalIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  progressSection: {
    gap: Spacing.two,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  percentText: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 32,
  },
  segmentBar: {
    flexDirection: 'row',
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 8,
    borderRadius: 4,
  },
  infoRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  infoBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
});
