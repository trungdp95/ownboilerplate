import { useCallback, useState } from 'react';
import { blockActions } from '../actions';
import type { BlockCheck } from '../types';

/** Trạng thái chặn của 1 user cụ thể (dùng trên trang hồ sơ / hội thoại). */
export function useBlockUser(userId: string) {
  const [check, setCheck] = useState<BlockCheck | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setCheck(await blockActions.check(userId));
    } catch (e: any) {
      setError(e.message || 'Không thể kiểm tra trạng thái chặn.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const block = useCallback(async () => {
    await blockActions.block(userId);
    setCheck((prev) => ({ you_blocked_them: true, they_blocked_you: prev?.they_blocked_you ?? false }));
  }, [userId]);

  const unblock = useCallback(async () => {
    await blockActions.unblock(userId);
    setCheck((prev) => ({ you_blocked_them: false, they_blocked_you: prev?.they_blocked_you ?? false }));
  }, [userId]);

  return { check, loading, error, reload, block, unblock };
}
