import { useCallback, useState } from 'react';
import { ratingActions } from '../actions';

/** Dùng trong `StarRating` (chế độ nhập) — gửi/đè đánh giá của chính mình. */
export function useSubmitRating(subjectType: string, subjectId: string) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = useCallback(async (rating: number, body?: string, tags?: string[]) => {
    setSubmitting(true);
    setError('');
    try {
      return await ratingActions.upsert({ subject_type: subjectType, subject_id: subjectId, rating, body, tags });
    } catch (e: any) {
      setError(e.message || 'Không thể gửi đánh giá.');
      return null;
    } finally {
      setSubmitting(false);
    }
  }, [subjectType, subjectId]);

  return { submit, submitting, error };
}
