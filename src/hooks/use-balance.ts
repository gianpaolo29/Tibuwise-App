import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { router } from 'expo-router';

import { api, ApiError } from '@/lib/api';
import {
  type BalanceData,
  getCachedBalance,
  getAppToken,
  setCachedBalance,
  clearAppToken,
} from '@/lib/storage';

const POLL_ACTIVE = 2_000;   // 2 s when app is in foreground — near real-time
const POLL_BG = 60_000;      // 60 s when backgrounded

export function useBalance() {
  const [data, setData] = useState<BalanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fetchingRef = useRef(false);
  const activeRef = useRef(true);

  const fetchBalance = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;

    try {
      const token = await getAppToken();
      if (!token) {
        setError('Not paired');
        setLoading(false);
        return;
      }

      const result = await api.get<BalanceData>('/v1/app/balance');
      setData(result);
      setError(null);
      setCachedBalance(result);
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        await clearAppToken();
        router.replace('/pair' as never);
        return;
      }

      const cached = await getCachedBalance();
      if (cached) setData(cached);
      setError(e instanceof ApiError ? e.message : 'Connection failed');
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, []);

  const startPolling = useCallback((interval: number) => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(fetchBalance, interval);
  }, [fetchBalance]);

  useEffect(() => {
    // Load cache first
    getCachedBalance().then((cached) => {
      if (cached) setData(cached);
    });

    // Initial fetch
    fetchBalance();

    // Start fast polling
    startPolling(POLL_ACTIVE);

    // Listen for app state changes — fast when active, slow when background
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        activeRef.current = true;
        fetchBalance();  // immediate fetch on resume
        startPolling(POLL_ACTIVE);
      } else {
        activeRef.current = false;
        startPolling(POLL_BG);
      }
    });

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      sub.remove();
    };
  }, [fetchBalance, startPolling]);

  return { data, loading, error, refresh: fetchBalance };
}
