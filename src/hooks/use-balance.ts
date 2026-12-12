import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { api, ApiError } from '@/lib/api';
import { getEcho, disconnectEcho, onEchoDisconnect } from '@/lib/echo';
import { onGoalChange } from '@/lib/goal-state';
import {
  type BalanceData,
  getCachedBalance,
  getAppToken,
  getDeviceId,
  setDeviceId,
  setCachedBalance,
  clearCachedBalance,
  clearAppToken,
} from '@/lib/storage';
import { notifyAuthChanged } from '@/lib/auth-state';

// ── Shared global store ──

type Listener = () => void;
const listeners = new Set<Listener>();

type StoreState = {
  data: BalanceData | null;
  error: string | null;
  loading: boolean;
};

let store: StoreState = { data: null, error: null, loading: true };

function getSnapshot(): StoreState {
  return store;
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function emit() {
  listeners.forEach((fn) => fn());
}

function updateStore(partial: Partial<StoreState>) {
  store = { ...store, ...partial };
  emit();
}

function updateData(updater: (prev: BalanceData | null) => BalanceData | null) {
  store = { ...store, data: updater(store.data) };
  emit();
}

// ── Global fetch & Echo ──

const POLL_FALLBACK = 30_000;
const MAX_FAILURES = 3;

let initialized = false;
let fetching = false;
let echoChannel: string | null = null;
let failCount = 0;

async function fetchBalance() {
  if (fetching) return;
  fetching = true;

  try {
    const token = await getAppToken();
    if (!token) {
      updateStore({ error: 'Not paired', loading: false });
      notifyAuthChanged();
      return;
    }

    const result = await api.get<BalanceData>('/v1/app/balance');
    failCount = 0;
    updateStore({ data: result, error: null, loading: false });
    setCachedBalance(result);

    if (result.device_id) {
      await setDeviceId(result.device_id);
    }
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      updateStore({ data: null, error: null, loading: false });
      await clearCachedBalance();
      await clearAppToken();
      disconnectEcho();
      notifyAuthChanged();
      return;
    }

    failCount++;

    if (failCount >= MAX_FAILURES) {
      updateStore({ data: null, error: null, loading: false });
      await clearCachedBalance();
      await clearAppToken();
      disconnectEcho();
      notifyAuthChanged();
      return;
    }

    const cached = await getCachedBalance();
    if (cached) updateStore({ data: cached });
    updateStore({ error: e instanceof ApiError ? e.message : 'Connection failed', loading: false });
  } finally {
    fetching = false;
  }
}

async function subscribeEcho() {
  const token = await getAppToken();
  const deviceId = await getDeviceId();

  if (!token || !deviceId) return;

  const channelName = `device.${deviceId}`;

  if (echoChannel === channelName) return;

  if (echoChannel) {
    try {
      const echo = await getEcho();
      echo.leave(echoChannel);
    } catch { /* ignore */ }
  }

  try {
    const echo = await getEcho();

    echo
      .private(channelName)
      .subscribed(() => {
        console.log('[Echo] Subscribed to', channelName);
      })
      .error(() => {
        console.warn('[Echo] Channel auth failed, disconnecting');
        disconnectEcho();
        echoChannel = null;
      })
      .listen('CoinDeposited', (e: { id: number; denomination: number; balance: number; deposited_at: string }) => {
        if (!e || typeof e.id !== 'number' || typeof e.balance !== 'number') return;

        updateData((prev) => {
          if (!prev) return prev;

          const newCoin = { id: e.id, denomination: e.denomination, deposited_at: e.deposited_at };
          const recentCoins = [newCoin, ...prev.recent_coins.filter((c) => c.id !== e.id)].slice(0, 10);

          let activeGoal = prev.active_goal;
          let milestonesHit = prev.milestones_hit;
          if (activeGoal) {
            const oldProgress = activeGoal.progress_percent;
            const newAmount = activeGoal.current_amount + e.denomination;
            const newProgress = Math.min(100, (newAmount / activeGoal.goal.target_amount) * 100);
            activeGoal = {
              ...activeGoal,
              current_amount: newAmount,
              progress_percent: newProgress,
              remaining: Math.max(0, activeGoal.goal.target_amount - newAmount),
            };

            const thresholds = [25, 50, 75, 100] as const;
            const newMilestones = thresholds.filter(
              (t) => oldProgress < t && newProgress >= t && !prev.milestones_hit.includes(t),
            );
            if (newMilestones.length > 0) {
              milestonesHit = [...prev.milestones_hit, ...newMilestones];
            }
          }

          const updated = {
            ...prev,
            balance: e.balance,
            today_deposits: prev.today_deposits + e.denomination,
            today_coins: prev.today_coins + 1,
            month_deposits: prev.month_deposits + e.denomination,
            recent_coins: recentCoins,
            active_goal: activeGoal,
            milestones_hit: milestonesHit,
          };

          setCachedBalance(updated);
          return updated;
        });
      })
      .listen('DeviceHeartbeat', (e: { is_online: boolean }) => {
        updateData((prev) => (prev ? { ...prev, is_online: e.is_online } : prev));
      });

    echoChannel = channelName;
  } catch (err) {
    console.error('[Echo] Failed to subscribe:', err);
  }
}

// Load cache at import time
getCachedBalance().then((cached) => {
  if (cached && !store.data) {
    updateStore({ data: cached, loading: false });
  }
});

function initGlobal() {
  if (initialized) return;
  initialized = true;

  fetchBalance().then(() => subscribeEcho());

  setInterval(fetchBalance, POLL_FALLBACK);

  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      fetchBalance().then(() => subscribeEcho());
    }
  });

  onGoalChange(() => fetchBalance());

  // When Echo disconnects (Pusher error, auth failure), reset channel
  // so next attempt re-subscribes instead of skipping
  onEchoDisconnect(() => {
    echoChannel = null;
    // Try to reconnect after a short delay
    setTimeout(() => {
      subscribeEcho();
    }, 3000);
  });
}

// ── Hook ──

export function useBalance() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    initGlobal();
  }, []);

  return {
    data: snap.data,
    loading: snap.loading && !snap.data,
    error: snap.error,
    refresh: fetchBalance,
  };
}
