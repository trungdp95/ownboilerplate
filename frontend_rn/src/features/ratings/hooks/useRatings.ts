import { useCallback, useEffect, useState } from 'react';
import { ratingActions } from '../actions';
import type { Rating, RatingSummary } from '../types';

/** List + summary + xoá đánh giá của chính mình cho 1 subject. */
export function useRatings(subjectType: string, subjectId: string) {
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [summary, setSummary] = useState<RatingSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async (page = 1, limit = 20) => {
    setLoading(true);
    setError('');
    try {
      const [list, sum] = await Promise.all([
        ratingActions.list(subjectType, subjectId, page, limit),
        ratingActions.summary(subjectType, subjectId),
      ]);
      setRatings(list.ratings);
      setSummary(sum);
    } catch (e: any) {
      setError(e.message || 'Không thể tải đánh giá.');
    } finally {
      setLoading(false);
    }
  }, [subjectType, subjectId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const remove = useCallback(async (id: string) => {
    await ratingActions.remove(id);
    setRatings((prev) => prev.filter((r) => r.id !== id));
  }, []);

  return { ratings, summary, loading, error, reload, remove };
}
