export interface PaymentPlan {
  code: string;
  name: string;
  description: string;
  pricePerDay: number;
  sortOrder: number;
}

export interface PaymentRequest {
  request_id: string;
  ref_code: string;
  amount: number;
  days: number;
  plan_code: string;
  expires_at: string;
  qr_url: string | null;
  message: string;
}

export interface PaymentStatus {
  id: string;
  plan_code: string;
  days: number;
  amount: number;
  ref_code: string;
  status: 'pending' | 'paid' | 'expired';
  paid_at: string | null;
  expires_at: string;
  resource_id: string | null;
}

export type PaymentStatusType = 'idle' | 'creating' | 'pending' | 'paid' | 'expired' | 'error';
