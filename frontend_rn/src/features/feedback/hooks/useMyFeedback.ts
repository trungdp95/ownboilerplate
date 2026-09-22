import { useCallback, useEffect, useState } from 'react';
import { feedbackActions } from '../actions';
import type { Feedback } from '../types';

export function useMyFeedback() {
  const [items, setItems] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async (page = 1, limit = 20) => {
    setLoading(true);
    setError('');
    try {
      const data = await feedbackActions.mine(page, limit);
      setItems(data.feedback);
    } catch (e: any) {
      setError(e.message || 'Không thể tải góp ý của bạn.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { items, loading, error, reload };
}
