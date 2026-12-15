import { useCallback, useEffect, useState } from 'react';
import { errorMessage, isAbortError } from '../api/todos';
import { fetchStats, type TodoStats } from '../api/stats';

type StatsStatus = 'loading' | 'ready' | 'error';

/** 统计接口有自己的 loading/error/data；失败不影响 Todo 列表。 */
export function useStats(search = '', dataRevision = 0) {
  const [stats, setStats] = useState<TodoStats | null>(null);
  const [status, setStatus] = useState<StatsStatus>('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setError('');
    fetchStats(controller.signal, search)
      .then((next) => {
        if (controller.signal.aborted) return;
        setStats(next);
        setStatus('ready');
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) return;
        setError(errorMessage(caught));
        setStatus('error');
      });
    return () => controller.abort();
  }, [attempt, search, dataRevision]);

  const retryStats = useCallback(() => setAttempt((previous) => previous + 1), []);
  return { stats, status, error, retryStats };
}
