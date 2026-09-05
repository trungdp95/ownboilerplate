# Payment Models

This directory contains database models for payment functionality.

## Implementation Required

The boilerplate payment service uses direct database queries in the service layer. You can either:

1. **Keep the current approach** - Database queries are in `services/paymentService.js`
2. **Create model files** - Extract database operations into separate model files for better organization

## Suggested Model Structure

If you want to create model files, consider:

- `paymentRequestModel.js` - Operations for payment_requests table
- `paymentTransactionModel.js` - Operations for payment_transactions table

## Example Model File

```javascript
// paymentRequestModel.js
export async function findPaymentRequestById(db, id) {
  const result = await db.query('SELECT * FROM payment_requests WHERE id = $1', [id]);
  return result.rows[0];
}

export async function findPaymentRequestByRefCode(db, refCode) {
  const result = await db.query('SELECT * FROM payment_requests WHERE ref_code = $1', [refCode]);
  return result.rows[0];
}
```
