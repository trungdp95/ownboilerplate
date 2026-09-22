export interface BlockedUser {
  id: string;
  full_name: string;
  avatar_url: string | null;
  blocked_at: string;
}

export interface BlockedPage {
  blocks: BlockedUser[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface BlockCheck {
  you_blocked_them: boolean;
  they_blocked_you: boolean;
}
