import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  APP_TOKEN: 'tibuwise_app_token',
  API_BASE_URL: 'tibuwise_api_base_url',
  CACHED_BALANCE: 'tibuwise_cached_balance',
  USER_NAME: 'tibuwise_user_name',
  FULL_NAME: 'tibuwise_full_name',
  AVATAR_URL: 'tibuwise_avatar_url',
  DEVICE_ID: 'tibuwise_device_id',
  PHONE_ID: 'tibuwise_phone_id',
} as const;

export async function getAppToken(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.APP_TOKEN);
}

export async function setAppToken(token: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.APP_TOKEN, token);
}

export async function clearAppToken(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.APP_TOKEN);
  await AsyncStorage.removeItem(KEYS.DEVICE_ID);
}

export async function getDeviceId(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(KEYS.DEVICE_ID);
  return raw ? Number(raw) : null;
}

export async function setDeviceId(id: number): Promise<void> {
  await AsyncStorage.setItem(KEYS.DEVICE_ID, String(id));
}

const DEFAULT_API_URL = 'https://savespark-tibuwise.on-forge.com/api';

export async function getApiBaseUrl(): Promise<string> {
  const stored = await AsyncStorage.getItem(KEYS.API_BASE_URL);
  // Migrate stale URLs from old local IPs
  if (stored && stored !== DEFAULT_API_URL && stored.includes('192.168.')) {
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

export async function clearCachedBalance(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.CACHED_BALANCE);
}

export async function getUserName(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.USER_NAME);
}

export async function setUserName(name: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.USER_NAME, name);
}

export async function getFullName(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.FULL_NAME);
}

export async function setFullName(name: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.FULL_NAME, name);
}

export async function getAvatarUrl(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.AVATAR_URL);
}

export async function setAvatarUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.AVATAR_URL, url);
}

/**
 * Returns a persistent phone ID, generating one on first call.
 * This uniquely identifies the phone across pairings.
 */
export async function getPhoneId(): Promise<string> {
  let id = await AsyncStorage.getItem(KEYS.PHONE_ID);
  if (!id) {
    id = 'ph-' + Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    await AsyncStorage.setItem(KEYS.PHONE_ID, id);
  }
  return id;
}

// ── Types ──

export type BalanceData = {
  device_id: number;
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
