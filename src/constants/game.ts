import type { Feather } from '@expo/vector-icons';

type FeatherIcon = React.ComponentProps<typeof Feather>['name'];

export const LEVEL_TITLES: Record<number, string> = {
  1: 'Saver',
  2: 'Collector',
  3: 'Hoarder',
  4: 'Treasurer',
  5: 'Tycoon',
  6: 'Legend',
  7: 'Mythic',
};

export const BADGE_META: Record<string, { icon: FeatherIcon; label: string; hint: string; colors: [string, string] }> = {
  first_coin:       { icon: 'disc',         label: 'First Coin',      hint: 'Drop your first coin',      colors: ['#60A5FA', '#3B82F6'] },
  saved_100:        { icon: 'award',        label: '\u20B1100 Club',   hint: 'Save \u20B1100 total',      colors: ['#34D399', '#10B981'] },
  saved_500:        { icon: 'star',         label: '\u20B1500 Club',   hint: 'Save \u20B1500 total',      colors: ['#FBBF24', '#F59E0B'] },
  saved_1000:       { icon: 'hexagon',      label: '\u20B11,000 Club', hint: 'Save \u20B11,000 total',    colors: ['#A78BFA', '#8B5CF6'] },
  streak_7:         { icon: 'zap',          label: '7-Day Streak',    hint: 'Save 7 days in a row',      colors: ['#FB923C', '#F97316'] },
  streak_30:        { icon: 'trending-up',  label: '30-Day Streak',   hint: 'Save 30 days in a row',     colors: ['#FACC15', '#EAB308'] },
  mission_complete: { icon: 'flag',         label: 'Mission Complete', hint: 'Complete a goal',           colors: ['#F59E0B', '#D97706'] },
  big_coin:         { icon: 'dollar-sign',  label: 'Big Coin',        hint: 'Deposit a \u20B120 coin',   colors: ['#F472B6', '#EC4899'] },
  early_bird:       { icon: 'sunrise',      label: 'Early Bird',      hint: 'Save before 8 AM',          colors: ['#FB923C', '#EA580C'] },
  comeback:         { icon: 'refresh-cw',   label: 'Comeback',        hint: 'Return after 7 days away',  colors: ['#4ADE80', '#16A34A'] },
};

export const ALL_BADGE_KEYS = Object.keys(BADGE_META);
