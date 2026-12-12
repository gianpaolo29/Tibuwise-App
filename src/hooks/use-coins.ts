import { useCallback, useEffect, useState } from 'react';

import { api, ApiError } from '@/lib/api';
import { clearAppToken } from '@/lib/storage';
import type { CoinData } from '@/lib/storage';
import { disconnectEcho } from '@/lib/echo';
import { notifyAuthChanged } from '@/lib/auth-state';

type PaginatedCoins = {
  data: CoinData[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

type Filters = {
  denomination?: number;
  from?: string;
  to?: string;
};

export function useCoins(filters?: Filters) {
  const [coins, setCoins] = useState<CoinData[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCoins = useCallback(
    async (pageNum: number, append = false) => {
      try {
        setLoading(true);
        const params: Record<string, string | number> = {
          page: pageNum,
          per_page: 50,
        };
        if (filters?.denomination && [1, 5, 10, 20].includes(filters.denomination)) {
          params.denomination = filters.denomination;
        }
        if (filters?.from && !isNaN(Date.parse(filters.from))) params.from = filters.from;
        if (filters?.to && !isNaN(Date.parse(filters.to))) params.to = filters.to;

        const result = await api.get<PaginatedCoins>('/v1/app/coins', params);
        setCoins((prev) => (append ? [...prev, ...result.data] : result.data));
        setPage(result.current_page);
        setLastPage(result.last_page);
        setError(null);
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          await clearAppToken();
          disconnectEcho();
          notifyAuthChanged();
          return;
        }
        setError(e instanceof Error ? e.message : 'Failed to fetch');
      } finally {
        setLoading(false);
      }
    },
    [filters?.denomination, filters?.from, filters?.to],
  );

  useEffect(() => {
    fetchCoins(1);
  }, [fetchCoins]);

  const loadMore = useCallback(() => {
    if (page < lastPage && !loading) {
      fetchCoins(page + 1, true);
    }
  }, [page, lastPage, loading, fetchCoins]);

  const refresh = useCallback(() => {
    fetchCoins(1);
  }, [fetchCoins]);

  return { coins, loading, error, loadMore, refresh, hasMore: page < lastPage };
}
