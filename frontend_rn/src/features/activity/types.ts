export type ActivityAction = 'view' | 'like' | 'save' | 'share' | 'click';

export interface ActivityStats {
  entity_type: string;
  entity_id: string;
  stats: Record<ActivityAction, number>;
}

export interface TrendingItem {
  entity_id: string;
  total: number;
  views: number;
  likes: number;
  saves: number;
  shares: number;
  unique_users: number;
}

export interface TrendingPage {
  entity_type: string;
  period_hours: number;
  trending: TrendingItem[];
}

export interface ActivityHistoryItem {
  id: string;
  entity_type: string;
  entity_id: string;
  action: ActivityAction;
  created_at: string;
}

export interface ActivityHistoryPage {
  history: ActivityHistoryItem[];
  pagination: { page: number; limit: number; total: number; pages: number };
}
