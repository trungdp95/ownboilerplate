import { useCallback, useEffect, useState } from 'react';
import { activityActions } from '../actions';
import type { ActivityStats } from '../types';

export function useActivityStats(entityType: string, entityId: string) {
  const [stats, setStats] = useState<ActivityStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStats(await activityActions.stats(entityType, entityId));
    } catch (e: any) {
      setError(e.message || 'Không thể tải thống kê.');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { stats, loading, error, reload };
}
