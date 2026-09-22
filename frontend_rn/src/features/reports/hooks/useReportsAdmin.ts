import { useCallback, useState } from 'react';
import { reportActions } from '../actions';
import type { Report, ReportAction } from '../types';

/** ADMIN — hàng đợi kiểm duyệt: list + resolve/dismiss/reviewing. */
export function useReportsAdmin() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async (status = 'open', page = 1, limit = 20) => {
    setLoading(true);
    setError('');
    try {
      const data = await reportActions.list({ status, page, limit });
      setReports(data.reports);
    } catch (e: any) {
      setError(e.message || 'Không thể tải danh sách báo cáo.');
    } finally {
      setLoading(false);
    }
  }, []);

  const resolve = useCallback(async (id: string, action: ReportAction, resolutionNotes?: string) => {
    const updated = await reportActions.update(id, { action, resolution_notes: resolutionNotes });
    setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
    return updated;
  }, []);

  return { reports, loading, error, reload, resolve };
}
