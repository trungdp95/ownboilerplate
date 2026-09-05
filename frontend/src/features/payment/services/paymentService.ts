/**
 * API client for payment via bank transfer (SePay)
 */
import { authHeaders } from '@/core/utils/auth';

export interface PaymentRequest {
  request_id: string;
  ref_code: string;
  amount: number;
  days: number;
  plan_code: string;
  expires_at: string;
  qr_url: string;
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

export async function createPayment(input: {
  plan_code: string;
  days: number;
  payload?: Record<string, unknown>;
}): Promise<PaymentRequest> {
  const res = await fetch('/api/payments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to create payment request.');
  }
  return res.json();
}

export async function getPaymentStatus(requestId: string): Promise<PaymentStatus> {
  const res = await fetch(`/api/payments/${requestId}`, { headers: authHeaders() });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to check payment status.');
  }
  return res.json();
}

export async function cancelPayment(requestId: string): Promise<void> {
  await fetch(`/api/payments/${requestId}/cancel`, {
    method: 'POST',
    headers: authHeaders(),
  }).catch(() => {});
}
