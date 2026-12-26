import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './apiService';
import { getDemoAnalytics, getDemoStats, DEMO_QUERIES } from './demoData';
import type { AnalyticsData, DashboardStats, QueryRecord } from '../types';

export type BackendStatus = 'connected' | 'offline' | 'checking';

export type DataSource = 'backend' | 'demo';

export function useBackendStatus(): {
  status: BackendStatus;
  checking: boolean;
  recheck: () => void;
} {
  const [status, setStatus] = useState<BackendStatus>('checking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus('checking');
    api.health()
      .then((res) => {
        if (!cancelled) setStatus(res.status === 'ok' ? 'connected' : 'offline');
      })
      .catch(() => {
        if (!cancelled) setStatus('offline');
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const recheck = useCallback(() => setAttempt((a) => a + 1), []);
  return { status, checking: status === 'checking', recheck };
}

interface LoadState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  source: DataSource | null;
  reload: () => void;
}

function useBackendData<T>(
  fetcher: () => Promise<T>,
  _demoFallback: () => T,
  deps: unknown[],
): LoadState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<DataSource | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetcher()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setSource('backend');
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        // Authenticated views never substitute sample data for personal records.
        setData(null);
        setSource(null);
        setError(err instanceof ApiError ? err.message : 'Unable to load data.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, ...deps]);

  const reload = useCallback(() => setAttempt((a) => a + 1), []);
  return { data, loading, error, source, reload };
}

export function useDashboardData(): LoadState<DashboardStats> {
  return useBackendData(
    () => api.getStats(),
    getDemoStats,
    [],
  );
}

export function useAnalyticsData(): LoadState<AnalyticsData> {
  return useBackendData(
    () => api.getAnalytics(),
    getDemoAnalytics,
    [],
  );
}

export function useQueries(): LoadState<QueryRecord[]> {
  return useBackendData(
    async () => {
      const res = await api.getQueries();
      return res.queries;
    },
    () => DEMO_QUERIES,
    [],
  );
}

