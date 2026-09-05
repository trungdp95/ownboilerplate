// routes/webhookRoutes.js — Webhook handler for payment gateway (SePay)
// Requires RAW BODY for HMAC verification — mount this router BEFORE express.json() in server.js
import { Router } from 'express';
import express from 'express';
import crypto from 'crypto';
import { markPaymentPaid, processPaymentCompletion } from '../services/paymentService.js';
import { REF_CODE_PREFIX } from '../../../core/config/payment.js';

const router = Router();

const REPLAY_WINDOW_SECONDS = 300;
const REF_CODE_PATTERN = new RegExp(`${REF_CODE_PREFIX}\\d{6,8}`);

// GET /api/webhooks/test — test endpoint for debugging
router.get('/test', (req, res) => {
  res.json({
    message: 'Webhook endpoint is accessible',
    timestamp: new Date().toISOString(),
    headers: {
      'x-timestamp': req.headers['x-timestamp'],
      'x-signature': req.headers['x-signature'] || req.headers['x-signature-sha256'],
    },
  });
});

// POST /api/webhooks/simulate-payment — simulate payment for testing (dev only)
router.post('/simulate-payment', async (req, res) => {
  const { ref_code } = req.body;
  if (!ref_code) {
    return res.status(400).json({ error: 'Missing ref_code' });
  }

  console.log('[webhook] Simulating payment for:', ref_code);

  try {
    const result = await markPaymentPaid(req.db, ref_code, 'SIMULATED-' + Date.now(), null);
    if (result.ok) {
      await processPaymentCompletion(req.db, result.request_id);
      return res.json({ success: true, request_id: result.request_id });
    }
    return res.status(400).json({ error: result.reason || 'Payment failed' });
  } catch (e) {
    console.error('[webhook] Simulate payment error:', e.message);
    return res.status(500).json({ error: e.message });
  }
});

/**
 * Verify webhook signature
 * @param {Buffer} rawBody - Raw request body
 * @param {string} timestamp - Timestamp from header
 * @param {string} signature - Signature from header
 */
function verifySignature(rawBody, timestamp, signature) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!signature || !timestamp || !secret) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > REPLAY_WINDOW_SECONDS) {
    return false;
  }
  const expected = 'sha256=' + crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

/**
 * Extract reference code from transaction data
 * @param {string} code - Transaction code
 * @param {string} content - Transaction content
 */
function extractRefCode(code, content) {
  for (const candidate of [code, content]) {
    if (!candidate) continue;
    const m = String(candidate).toUpperCase().match(REF_CODE_PATTERN);
    if (m) return m[0];
  }
  return null;
}

// POST /api/webhooks/payment — main webhook endpoint
router.post('/payment', express.raw({ type: () => true, limit: '1mb' }), async (req, res) => {
  console.log('[webhook] Payment webhook received');
  const rawBody = req.body; // Buffer
  const timestamp = req.headers['x-timestamp'];
  const signature = req.headers['x-signature'] || req.headers['x-signature-sha256'];

  console.log('[webhook] Headers:', { timestamp, signature: signature?.substring(0, 20) + '...' });

  if (!verifySignature(rawBody, timestamp, signature)) {
    console.log('[webhook] Invalid signature');
    return res.status(401).json({
      error: { code: 'INVALID_SIGNATURE', message: 'Invalid signature or request expired' }
    });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
    console.log('[webhook] Payload:', JSON.stringify(payload, null, 2));
  } catch {
    console.log('[webhook] Invalid JSON');
    return res.status(400).json({
      error: { code: 'INVALID_PAYLOAD', message: 'Invalid JSON payload' }
    });
  }

  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    // 1. Log transaction first — reconciliation data must be preserved even if business logic fails
    // Idempotent by transaction ID (gateway retry protection)
    const tx = await client.query(
      `INSERT INTO payment_transactions
         (transaction_id, gateway, transaction_date, account_number, amount, content, reference_code, body)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (transaction_id) DO NOTHING
       RETURNING id`,
      [
        payload.id,
        payload.gateway || 'sepay',
        payload.transactionDate,
        payload.accountNumber,
        Math.round(payload.transferAmount || 0),
        payload.content,
        payload.referenceCode || payload.code,
        JSON.parse(rawBody.toString('utf8')),
      ]
    );

    const inserted = tx.rows[0];
    if (!inserted) {
      // Duplicate — gateway retry. Return 200 to stop retries.
      return res.json({ data: { duplicate: true }, message: 'ok' });
    }

    const txId = inserted.id;

    const isIn = payload.transferType === 'in';
    const central = process.env.PAYMENT_CENTRAL_ACCOUNT_NUMBER;
    const isCentral = !central || payload.accountNumber === central;

    console.log('[webhook] Transaction check:', { isIn, isCentral, accountNumber: payload.accountNumber, central });

    let matchedRequestId = null;
    if (isIn && isCentral) {
      const refCode = extractRefCode(payload.code, payload.content);
      console.log('[webhook] Extracted ref_code:', refCode);
      if (refCode) {
        const transferAmount = payload.transferType === 'in' ? Math.round(payload.transferAmount || 0) : 0;
        const result = await markPaymentPaid(client, refCode, payload.id, transferAmount);
        console.log('[webhook] Payment result:', result);
        if (result.ok) {
          matchedRequestId = result.request_id;
          // Process payment completion after successful payment
          await processPaymentCompletion(client, result.request_id);
        }
      } else {
        console.log('[webhook] No ref_code found in transaction');
      }
    } else {
      console.log('[webhook] Transaction not eligible: not incoming or not central account');
    }

    // Update payment_transactions with matched request ID
    if (matchedRequestId) {
      await client.query(
        `UPDATE payment_transactions
         SET matched_request_id = $1
         WHERE id = $2`,
        [matchedRequestId, txId]
      );
    }

    console.log('[webhook] Response:', { success: true, duplicate: false, matched_request_id: matchedRequestId });
    return res.json({
      data: {
        duplicate: false,
        matched_request_id: matchedRequestId
      },
      message: 'ok'
    });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('[webhook] webhook error:', e.message);
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: e.message }
    });
  } finally {
    client.release();
  }
});

export default router;
