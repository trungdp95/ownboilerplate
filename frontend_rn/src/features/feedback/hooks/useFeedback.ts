import { useCallback, useState } from 'react';
import { feedbackActions } from '../actions';
import type { FeedbackType } from '../types';

/** Dùng trong `FeedbackDialog` — gửi góp ý về app. */
export function useFeedback() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const submit = useCallback(async (content: string, type?: FeedbackType, imageUrl?: string) => {
    setSubmitting(true);
    setError('');
    setSuccess(false);
    try {
      await feedbackActions.create({ content, type, image_url: imageUrl });
      setSuccess(true);
    } catch (e: any) {
      setError(e.message || 'Không thể gửi góp ý.');
    } finally {
      setSubmitting(false);
    }
  }, []);

  const reset = useCallback(() => {
    setError('');
    setSuccess(false);
  }, []);

  return { submit, submitting, error, success, reset };
}
