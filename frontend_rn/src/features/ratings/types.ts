export interface Rating {
  id: string;
  subject_type: string;
  subject_id: string;
  reviewer_id: string;
  reviewer_name?: string;
  reviewer_avatar?: string | null;
  rating: number;
  body: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface RatingUpsertResult {
  rating: Rating;
  created: boolean;
}

export interface RatingPage {
  ratings: Rating[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface RatingSummary {
  subject_type: string;
  subject_id: string;
  average: number;
  count: number;
  distribution: Record<'1' | '2' | '3' | '4' | '5', number>;
}
