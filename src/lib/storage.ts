import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  APP_TOKEN: 'tibuwise_app_token',
  API_BASE_URL: 'tibuwise_api_base_url',
  CACHED_BALANCE: 'tibuwise_cached_balance',
} as const;

export async function getAppToken(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.APP_TOKEN);
}

export async function setAppToken(token: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.APP_TOKEN, token);
}

export async function clearAppToken(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.APP_TOKEN);
}

const DEFAULT_API_URL = 'http://192.168.0.104:8080/api';

export async function getApiBaseUrl(): Promise<string> {
  const stored = await AsyncStorage.getItem(KEYS.API_BASE_URL);
  // Migrate stale URLs from old IPs
  if (stored && stored !== DEFAULT_API_URL && stored.includes('192.168.0.113')) {
    await AsyncStorage.removeItem(KEYS.API_BASE_URL);
    await AsyncStorage.removeItem(KEYS.CACHED_BALANCE);
    return DEFAULT_API_URL;
  }
  return stored ?? DEFAULT_API_URL;
}

export async function setApiBaseUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.API_BASE_URL, url);
}

export async function getCachedBalance(): Promise<BalanceData | null> {
  const raw = await AsyncStorage.getItem(KEYS.CACHED_BALANCE);
  return raw ? JSON.parse(raw) : null;
}

export async function setCachedBalance(data: BalanceData): Promise<void> {
  await AsyncStorage.setItem(KEYS.CACHED_BALANCE, JSON.stringify(data));
}

// ── Types ──

export type BalanceData = {
  balance: number;
  today_deposits: number;
  today_coins: number;
  month_deposits: number;
  streak: StreakInfo;
  level: LevelInfo;
  recent_coins: CoinData[];
  active_goal: GoalProgressData | null;
  milestones_hit: number[];
  pending_uploads: number;
  is_online: boolean;
  badges: BadgeData[];
};

export type StreakInfo = {
  current: number;
  has_today: boolean;
  at_risk: boolean;
  freeze_available: boolean;
};

export type LevelInfo = {
  level: number;
  title: string;
  xp: number;
  xp_in_level: number;
  xp_for_next: number;
  progress: number;
  next_title: string | null;
};

export type CoinData = {
  id: number;
  denomination: number;
  deposited_at: string;
};

export type GoalProgressData = {
  goal: {
    id: number;
    name: string;
    target_amount: number;
    deadline: string | null;
    is_active: boolean;
  };
  current_amount: number;
  progress_percent: number;
  remaining: number;
  projected_finish_date: string | null;
};

export type BadgeData = {
  type: string;
  earned_at: string;
};
