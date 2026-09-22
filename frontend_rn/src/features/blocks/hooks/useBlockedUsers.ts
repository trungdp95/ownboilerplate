import { useCallback, useEffect, useState } from 'react';
import { blockActions } from '../actions';
import type { BlockedUser } from '../types';

export function useBlockedUsers() {
  const [blocks, setBlocks] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async (page = 1, limit = 20) => {
    setLoading(true);
    setError('');
    try {
      const data = await blockActions.list(page, limit);
      setBlocks(data.blocks);
    } catch (e: any) {
      setError(e.message || 'Không thể tải danh sách chặn.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const unblock = useCallback(async (userId: string) => {
    await blockActions.unblock(userId);
    setBlocks((prev) => prev.filter((b) => b.id !== userId));
  }, []);

  return { blocks, loading, error, reload, unblock };
}
