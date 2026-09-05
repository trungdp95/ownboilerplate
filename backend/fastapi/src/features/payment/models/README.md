# Payment Models

This directory contains database models for payment functionality.

## Implementation Required

The boilerplate payment service uses direct database queries in the service layer. You can either:

1. **Keep the current approach** - Database queries are in `services/payment_service.py`
2. **Create model files** - Extract database operations into separate model files for better organization

## Suggested Model Structure

If you want to create model files, consider:

- `payment_request_model.py` - Operations for payment_requests table
- `payment_transaction_model.py` - Operations for payment_transactions table

## Example Model File

```python
# payment_request_model.py
async def find_payment_request_by_id(db, request_id):
    row = await db.fetchrow("SELECT * FROM payment_requests WHERE id = $1", request_id)
    return dict(row) if row else None

async def find_payment_request_by_ref_code(db, ref_code):
    row = await db.fetchrow("SELECT * FROM payment_requests WHERE ref_code = $1", ref_code)
    return dict(row) if row else None
```
