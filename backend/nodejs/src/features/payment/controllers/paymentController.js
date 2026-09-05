import * as paymentService from '../services/paymentService.js';

export async function createPayment(req, res, next) {
  const { plan_code, days, payload } = req.body || {};
  try {
    const request = await paymentService.createPaymentRequest(req.db, req.user.id, {
      planCode: plan_code,
      days,
      payload,
    });
    res.status(201).json({
      request_id: request.id,
      ref_code: request.ref_code,
      amount: Number(request.amount),
      days: request.days,
      plan_code: request.plan_code,
      expires_at: request.expires_at,
      qr_url: buildQrUrl(request.amount, request.ref_code),
      message: `Transfer with content "${request.ref_code}" to confirm payment.`,
    });
  } catch (e) {
    next(e);
  }
}

export async function getPayment(req, res, next) {
  try {
    const row = await paymentService.getPaymentStatus(req.params.id, req.user.id);
    if (!row) return res.status(404).json({ error: 'Payment request not found.' });

    // If paid but resource not created (webhook failed), create it now
    if (row.status === 'paid' && !row.resource_id) {
      const resourceId = await paymentService.processPaymentCompletion(req.db, row.id);
      if (resourceId) row.resource_id = resourceId;
    }
    res.json(row);
  } catch (e) {
    next(e);
  }
}

export async function cancelPayment(req, res, next) {
  try {
    const ok = await paymentService.cancelPaymentRequest(req.db, req.params.id, req.user.id);
    res.json({ ok });
  } catch (e) {
    next(e);
  }
}

/**
 * Build QR code URL for VietQR
 * @param {number} amount - Amount to transfer
 * @param {string} refCode - Reference code for transfer content
 */
function buildQrUrl(amount, refCode) {
  const account = process.env.PAYMENT_CENTRAL_ACCOUNT_NUMBER;
  const bank = process.env.PAYMENT_CENTRAL_BANK_CODE || 'VCB';
  return account
    ? `https://img.vietqr.io/image/${bank}-${account}-compact2.png?amount=${amount}&addInfo=${refCode}`
    : null;
}
