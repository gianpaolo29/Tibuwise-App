export const LEVEL_TITLES: Record<number, string> = {
  1: 'Saver',
  2: 'Collector',
  3: 'Hoarder',
  4: 'Treasurer',
  5: 'Tycoon',
  6: 'Legend',
  7: 'Mythic',
};

export const BADGE_META: Record<string, { emoji: string; label: string; hint: string }> = {
  first_coin:      { emoji: '🪙', label: 'First Coin',      hint: 'Drop your first coin' },
  saved_100:       { emoji: '💯', label: '₱100 Club',       hint: 'Save ₱100 total' },
  saved_500:       { emoji: '🌟', label: '₱500 Club',       hint: 'Save ₱500 total' },
  saved_1000:      { emoji: '💎', label: '₱1,000 Club',     hint: 'Save ₱1,000 total' },
  streak_7:        { emoji: '🔥', label: '7-Day Streak',    hint: 'Save 7 days in a row' },
  streak_30:       { emoji: '⚡', label: '30-Day Streak',   hint: 'Save 30 days in a row' },
  mission_complete:{ emoji: '🏆', label: 'Mission Complete', hint: 'Complete a goal' },
  big_coin:        { emoji: '👑', label: 'Big Coin',         hint: 'Deposit a ₱20 coin' },
  early_bird:      { emoji: '🌅', label: 'Early Bird',       hint: 'Save before 8 AM' },
  comeback:        { emoji: '💪', label: 'Comeback',         hint: 'Return after 7 days away' },
};

export const ALL_BADGE_KEYS = Object.keys(BADGE_META);
