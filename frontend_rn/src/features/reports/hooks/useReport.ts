import { useCallback, useState } from 'react';
import { reportActions } from '../actions';
import type { ReportReason } from '../types';

/** Dùng trong `ReportDialog` — gửi 1 báo cáo cho 1 entity. */
export function useReport() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const submit = useCallback(async (entityType: string, entityId: string, reason: ReportReason, description?: string) => {
    setSubmitting(true);
    setError('');
    setSuccess(false);
    try {
      await reportActions.create({ entity_type: entityType, entity_id: entityId, reason, description });
      setSuccess(true);
    } catch (e: any) {
      setError(e.message || 'Không thể gửi báo cáo.');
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
