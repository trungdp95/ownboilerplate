// services/paymentService.js — Payment service for bank transfer (SePay)
// Creates payment requests with ref_code, marks as paid when webhook matches,
// and handles idempotent payment processing.

import { REF_CODE_PREFIX, PLAN_DURATIONS, computePaymentAmount } from '../../../core/config/payment.js';

const REQUEST_TTL_MINUTES = 30; // Request expires after 30 minutes if unpaid

/**
 * Create a payment request for bank transfer
 * @param {string} userId - User ID
 * @param {object} options - Payment options
 * @param {string} options.planCode - Plan code
 * @param {number} options.days - Number of days
 * @param {object} options.payload - Additional payload data
 * @param {string} options.createdBy - User ID who created the request
 */
export async function createPaymentRequest(db, userId, { planCode, days, payload, createdBy = null }) {
  const plan = computePaymentAmount(planCode, Number(days));
  if (plan.total <= 0) {
    const err = new Error('Free plan does not require payment.');
    err.status = 400;
    throw err;
  }

  if (!PLAN_DURATIONS.includes(Number(days))) {
    const err = new Error(`Invalid duration. Only accepts: ${PLAN_DURATIONS.join(', ')} days.`);
    err.status = 400;
    throw err;
  }

  // Generate unique reference code
  let refCode;
  do {
    const digitCount = Math.floor(Math.random() * 3) + 6; // 6, 7, or 8 digits
    const min = Math.pow(10, digitCount - 1);
    const max = Math.pow(10, digitCount) - 1;
    const randomDigits = String(Math.floor(min + Math.random() * (max - min + 1)));
    refCode = REF_CODE_PREFIX + randomDigits;
    const dup = await db.query('SELECT 1 FROM payment_requests WHERE ref_code = $1', [refCode]);
    if (!dup.rowCount) break;
  } while (true);

  const expiresAt = new Date(Date.now() + REQUEST_TTL_MINUTES * 60 * 1000);
  const result = await db.query(
    `INSERT INTO payment_requests
       (user_id, plan_code, days, amount, ref_code, status, expires_at, payload, created_by)
     VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, $8)
     RETURNING *`,
    [userId, planCode, Number(days), plan.total, refCode, expiresAt, JSON.stringify(payload || {}), createdBy ?? userId]
  );
  return result.rows[0];
}

/**
 * Mark payment as paid when webhook matches ref_code
 * Atomic: only succeeds if request is still 'pending', not expired, and transfer amount >= required amount
 * @param {object} db - Database connection
 * @param {string} refCode - Reference code from bank transfer
 * @param {string} transactionId - Gateway transaction ID
 * @param {number} transferAmount - Amount transferred (null to skip amount check)
 */
export async function markPaymentPaid(db, refCode, transactionId, transferAmount) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const upd = await client.query(
      `UPDATE payment_requests
       SET status = 'paid', paid_at = now(), transaction_id = $2
       WHERE ref_code = $1 AND status = 'pending' AND expires_at > now()
         AND ($3::numeric IS NULL OR amount <= $3::numeric)
       RETURNING id, user_id`,
      [refCode, transactionId, transferAmount]
    );

    if (upd.rowCount === 0) {
      const existing = await client.query(
        'SELECT status FROM payment_requests WHERE ref_code = $1', [refCode]
      );
      await client.query('COMMIT');
      if (!existing.rows[0]) return { ok: false, reason: 'REF_CODE_NOT_FOUND' };
      if (existing.rows[0].status === 'paid') return { ok: false, reason: 'ALREADY_PAID' };
      if (existing.rows[0].status === 'expired') return { ok: false, reason: 'EXPIRED' };
      return { ok: false, reason: 'AMOUNT_MISMATCH' };
    }

    const req = upd.rows[0];
    await client.query('COMMIT');
    return { ok: true, request_id: req.id };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

/**
 * Get payment request status
 * @param {object} db - Database connection
 * @param {string} requestId - Payment request ID
 * @param {string} userId - User ID (for authorization)
 */
export async function getPaymentStatus(db, requestId, userId) {
  const result = await db.query(
    `SELECT id, plan_code, days, amount, ref_code, status, paid_at, expires_at, resource_id
     FROM payment_requests WHERE id = $1 AND user_id = $2`,
    [requestId, userId]
  );
  return result.rows[0];
}

/**
 * Cancel a pending payment request
 * @param {object} db - Database connection
 * @param {string} requestId - Payment request ID
 * @param {string} userId - User ID (for authorization)
 */
export async function cancelPaymentRequest(db, requestId, userId) {
  const result = await db.query(
    `UPDATE payment_requests SET status = 'expired'
     WHERE id = $1 AND user_id = $2 AND status = 'pending'
     RETURNING id`,
    [requestId, userId]
  );
  return result.rowCount > 0;
}

/**
 * Process payment completion (idempotent)
 * Override this function to handle post-payment actions like creating resources
 * @param {object} db - Database connection
 * @param {string} requestId - Payment request ID
 */
export async function processPaymentCompletion(db, requestId) {
  // Override this in your implementation to handle post-payment logic
  // e.g., create subscription, unlock features, etc.
  const res = await db.query('SELECT * FROM payment_requests WHERE id = $1', [requestId]);
  const row = res.rows[0];
  if (!row) return null;
  if (row.status !== 'paid') return row.resource_id ?? null;
  if (row.resource_id) return row.resource_id;

  // TODO: Implement your post-payment logic here
  // const resourceId = await createYourResource(row.user_id, row.payload);
  // await db.query('UPDATE payment_requests SET resource_id = $1 WHERE id = $2', [resourceId, requestId]);
  // return resourceId;

  return null;
}
