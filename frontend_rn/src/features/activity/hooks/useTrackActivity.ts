import { useCallback } from 'react';
import { activityActions } from '../actions';
import type { ActivityAction } from '../types';

/** Fire-and-forget helper cho các màn hình cần bắn event view/like/save/share/click. */
export function useTrackActivity(entityType: string) {
  return useCallback((entityId: string, action: ActivityAction) => {
    void activityActions.track(entityType, entityId, action);
  }, [entityType]);
}
