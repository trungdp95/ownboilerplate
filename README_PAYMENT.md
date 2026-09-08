# Payment Authentication Boilerplate

Payment authentication boilerplate for bank transfer (SePay) integration following SRP + Feature-based architecture.

> **Backend variants:** Express nằm ở `backend/nodejs/`, FastAPI nằm ở `backend/fastapi/` — cùng logic payment, migrations (`008`, `009`) và API contract. Xem `backend/fastapi/README.md`.

## Features

- **Bank Transfer Payment** - QR code generation via VietQR
- **Reference Code System** - Unique ref_code for each payment request
- **Webhook Integration** - Secure webhook handling with HMAC signature verification
- **Idempotent Processing** - Safe retry handling for payment completion
- **Status Polling** - Frontend polling for payment status updates
- **Transaction Logging** - Complete audit trail for all transactions
- **Request Expiration** - Automatic expiration of unpaid requests (30 minutes)

## Architecture

### Backend (Node.js/Express)
```
backend/src/
├── features/payment/
│   ├── controllers/     # HTTP request handlers
│   ├── models/          # Database operations (TODO: implement)
│   ├── services/        # Business logic
│   └── routes/          # Route definitions
├── core/
│   └── config/          # Payment configuration
└── database/migrations/ # SQL migrations
```

### Frontend (Next.js App Router)
```
frontend/src/
├── features/payment/
│   ├── hooks/           # React hooks (usePayment)
│   ├── services/        # API client
│   ├── types/           # TypeScript types
│   └── components/      # Payment components
```

### Backend (FastAPI/Python)
```
backend/fastapi/src/
├── features/payment/
│   ├── controllers/     # HTTP request handlers
│   ├── models/          # Database operations (TODO: implement)
│   ├── services/        # Business logic
│   ├── schemas/         # Pydantic request models
│   └── routes/          # payment_router.py + webhook_router.py
├── core/
│   └── config/          # Payment configuration
└── database/migrations/ # SQL migrations
```

> **Lưu ý FastAPI:** webhook đọc raw body bằng `await request.body()` nên KHÔNG cần
> mount trước body parser như bước 6 dưới đây (dòng hướng dẫn Express).

## Quick Start

### Backend

1. **Navigate to backend directory:**
```bash
cd boilerplate/backend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Setup environment variables:**
```bash
cp .env.example .env
# Edit .env with your values
```

Required variables:
```env
DATABASE_URL=postgresql://user:password@host:5432/dbname
PAYMENT_CENTRAL_ACCOUNT_NUMBER=your_bank_account_number
PAYMENT_CENTRAL_BANK_CODE=VCB
PAYMENT_WEBHOOK_SECRET=your_webhook_secret_min_32_chars
PORT=3000
```

4. **Setup database:**
```bash
# Run migrations (in order)
psql -U postgres -d dbname -f database/migrations/008_create_payment_requests_table.sql
psql -U postgres -d dbname -f database/migrations/009_create_payment_transactions_table.sql
```

5. **Implement database models:**
   - Replace `TODO` comments in `src/features/payment/models/` with actual database queries
   - The boilerplate uses `pg` (node-postgres) but you can use Prisma, Sequelize, etc.

6. **Mount webhook router BEFORE express.json():**
```javascript
import webhookRoutes from './src/features/payment/routes/webhookRoutes.js';

// Mount webhook router BEFORE body parser
app.use('/api/webhooks', webhookRoutes);
app.use(express.json());
```

7. **Mount payment routes:**
```javascript
import paymentRoutes from './src/features/payment/routes/paymentRoutes.js';

app.use('/api/payments', paymentRoutes);
```

8. **Start server:**
```bash
npm run dev    # Development with hot reload
npm start      # Production
```

### Frontend

1. **Navigate to frontend directory:**
```bash
cd boilerplate/frontend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Setup environment variables:**
```bash
cp .env.example .env.local
# Edit .env.local with your values
```

Required variables:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

4. **Use the payment hook in your component:**
```tsx
'use client';
import { usePayment } from '@/features/payment/hooks/usePayment';

export default function PaymentComponent() {
  const { 
    status, 
    request, 
    error, 
    timeLeft, 
    setTimeLeft,
    createPayment, 
    reset 
  } = usePayment();

  const handlePayment = async () => {
    await createPayment('basic', 30, { /* additional payload */ });
  };

  return (
    <div>
      <button onClick={handlePayment}>Pay with Bank Transfer</button>
      {status === 'pending' && request && (
        <img src={request.qr_url} alt="QR Code" />
      )}
    </div>
  );
}
```

## Usage

### Create Payment Request

```javascript
POST /api/payments
{
  "plan_code": "basic",
  "days": 30,
  "payload": { /* optional data */ }
}

Response:
{
  "request_id": "uuid",
  "ref_code": "PAY123456",
  "amount": 99000,
  "days": 30,
  "plan_code": "basic",
  "expires_at": "2024-01-01T00:30:00Z",
  "qr_url": "https://img.vietqr.io/image/...",
  "message": "Transfer with content \"PAY123456\" to confirm payment."
}
```

### Poll Payment Status

```javascript
GET /api/payments/:id

Response:
{
  "id": "uuid",
  "plan_code": "basic",
  "days": 30,
  "amount": 99000,
  "ref_code": "PAY123456",
  "status": "paid",
  "paid_at": "2024-01-01T00:15:00Z",
  "expires_at": "2024-01-01T00:30:00Z",
  "resource_id": "uuid" // ID of created resource
}
```

### Cancel Payment Request

```javascript
POST /api/payments/:id/cancel

Response:
{
  "ok": true
}
```

### Webhook Endpoint

```javascript
POST /api/webhooks/payment
Headers:
  x-timestamp: 1234567890
  x-signature: sha256=...

Body: (SePay transaction payload)
```

## API Endpoints

### Public
- `POST /api/payments` - Create payment request (requires auth)
- `GET /api/payments/:id` - Get payment status (requires auth)
- `POST /api/payments/:id/cancel` - Cancel payment request (requires auth)
- `POST /api/webhooks/payment` - Payment gateway webhook (signature protected)
- `GET /api/webhooks/test` - Test webhook endpoint
- `POST /api/webhooks/simulate-payment` - Simulate payment (dev only)

## Security Features

1. **HMAC Signature Verification** - Webhook signature verification with replay protection
2. **Idempotent Processing** - Safe retry handling for duplicate webhook calls
3. **Request Expiration** - Automatic expiration of unpaid requests
4. **Amount Validation** - Transfer amount validation before marking as paid
5. **Transaction Logging** - Complete audit trail for reconciliation

## Customization

### Change payment plans
Edit `backend/src/core/config/payment.js`:
```javascript
export const PAYMENT_PLANS = {
  basic: {
    code: 'basic',
    name: 'Gói cơ bản',
    price_per_day: 3300,
    // ...
  },
  // Add more plans
};
```

### Change reference code prefix
Edit `backend/src/core/config/payment.js`:
```javascript
export const REF_CODE_PREFIX = 'YOUR_PREFIX';
```

### Implement post-payment logic
Edit `backend/src/features/payment/services/paymentService.js`:
```javascript
export async function processPaymentCompletion(db, requestId) {
  // Implement your post-payment logic here
  // e.g., create subscription, unlock features, etc.
  const resourceId = await createYourResource(row.user_id, row.payload);
  await db.query('UPDATE payment_requests SET resource_id = $1 WHERE id = $2', [resourceId, requestId]);
  return resourceId;
}
```

## SePay Configuration

1. **Register account on SePay Dashboard**
2. **Configure payment code structure:**
   - Prefix: `PAY` (or your custom prefix)
   - Digits: 6-8 random digits
3. **Set webhook URL:**
   - Production: `https://your-domain.com/api/webhooks/payment`
   - Development: Use ngrok or similar for local testing
4. **Get webhook secret** and set in `PAYMENT_WEBHOOK_SECRET`

## Testing

### Simulate Payment (Development)
```bash
curl -X POST http://localhost:3000/api/webhooks/simulate-payment \
  -H "Content-Type: application/json" \
  -d '{"ref_code": "PAY123456"}'
```

### Test Webhook Endpoint
```bash
curl http://localhost:3000/api/webhooks/test
```

## Database Schema

### payment_requests
- Stores payment requests with ref_code
- Links to user and created resource
- Tracks status (pending/paid/expired)

### payment_transactions
- Logs all transactions from payment gateway
- Used for reconciliation and audit
- Links to payment requests

## License

MIT
