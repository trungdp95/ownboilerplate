import { useState, useCallback, useRef } from 'react';
import { createPayment, getPaymentStatus, cancelPayment } from '../services/paymentService';
import type { PaymentRequest, PaymentStatus, PaymentStatusType } from '../types/payment';

export function usePayment() {
  const [status, setStatus] = useState<PaymentStatusType>('idle');
  const [request, setRequest] = useState<PaymentRequest | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null);
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState('');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const pollStatus = useCallback(async (requestId: string) => {
    clearPolling();
    pollRef.current = setInterval(async () => {
      try {
        const data = await getPaymentStatus(requestId);
        setPaymentStatus(data);
        if (data.status === 'paid') {
          setStatus('paid');
          clearPolling();
        } else if (data.status === 'expired') {
          setStatus('expired');
          clearPolling();
        }
      } catch {
        // Keep pending state, retry on next poll
      }
    }, 5000);
  }, [clearPolling]);

  const createPaymentRequest = useCallback(async (planCode: string, days: number, payload?: Record<string, unknown>) => {
    setError('');
    setStatus('creating');
    try {
      const data = await createPayment({ plan_code: planCode, days, payload });
      setRequest(data);
      setStatus('pending');
      pollStatus(data.request_id);
    } catch (e: any) {
      setError(e.message || 'Failed to create payment request.');
      setStatus('error');
    }
  }, [pollStatus]);

  const cancelPaymentRequest = useCallback(async (requestId: string) => {
    clearPolling();
    await cancelPayment(requestId);
    setStatus('idle');
    setRequest(null);
    setPaymentStatus(null);
  }, [clearPolling]);

  const reset = useCallback(() => {
    clearPolling();
    setStatus('idle');
    setRequest(null);
    setPaymentStatus(null);
    setError('');
    setTimeLeft('');
  }, [clearPolling]);

  return {
    status,
    request,
    paymentStatus,
    error,
    timeLeft,
    setTimeLeft,
    createPayment: createPaymentRequest,
    cancelPayment: cancelPaymentRequest,
    reset,
  };
}
