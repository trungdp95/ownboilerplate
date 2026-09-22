import { apiFetch } from '../../core/api/client';
import { getToken } from '../../core/utils/auth';
import type { PaymentRequest, PaymentStatus } from './types';

async function authToken(): Promise<string> {
  const token = await getToken();
  if (!token) throw new Error('Bạn cần đăng nhập để thực hiện thanh toán.');
  return token;
}

export const paymentActions = {
  async createPayment(input: { plan_code: string; days: number; payload?: Record<string, unknown> }): Promise<PaymentRequest> {
    const token = await authToken();
    const res = await apiFetch<PaymentRequest>('/payments', { method: 'POST', body: JSON.stringify(input) }, token);
    if (!res.ok || !res.data) throw new Error(res.error || 'Failed to create payment request.');
    return res.data;
  },

  async getPaymentStatus(requestId: string): Promise<PaymentStatus> {
    const token = await authToken();
    const res = await apiFetch<PaymentStatus>(`/payments/${encodeURIComponent(requestId)}`, {}, token);
    if (!res.ok || !res.data) throw new Error(res.error || 'Failed to check payment status.');
    return res.data;
  },

  async cancelPayment(requestId: string): Promise<void> {
    const token = await authToken();
    await apiFetch(`/payments/${encodeURIComponent(requestId)}/cancel`, { method: 'POST' }, token).catch(() => {});
  },
};
