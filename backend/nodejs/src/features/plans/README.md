# Plans feature — subscription + quota guard (policy-as-data)

Bóc từ app nguồn QuetNha: `config/plans.js` + `services/planService.js` +
`services/usageService.js` + `middleware/planGuard.js`. Tổ chức theo
`ARCHITECTURE.md` (MVC + feature-based).

## Cấu trúc

```
features/plans/
├── controllers/planController.js   # HTTP handlers
├── middleware/planGuard.js         # Guard middleware theo plan của user
├── routes/planRoutes.js            # Route definitions (/api/plans)
└── services/
    ├── planService.js              # getPlanStatus, listPlans, activatePlan,
    │                               # createUpgradeRequest, markUpgradeRequestPaid, admin...
    └── usageService.js             # incrementUsage, getUsage, checkQuota
```

Config chính: `core/config/plans.js` — **single source of truth** cho gói + guard
policy (sửa file này là guard tự đổi theo, không cần sửa route/middleware).
Bảng `plans` trong DB chỉ để hiển thị/admin; guard chạy luôn đọc config.

## API (mounted tại `/api/plans`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| GET | `/` | – | Danh sách gói (kèm guards) |
| GET | `/status` | JWT | Trạng thái plan của user + guards + usage hiện tại |
| POST | `/upgrade` | JWT | Tạo yêu cầu nâng cấp (`plan_code`, `days`) → `ref_code` + QR VietQR |
| GET | `/upgrade/:id` | JWT | Poll trạng thái yêu cầu |
| GET | `/upgrade-request/:ref_code/status` | JWT | Poll theo ref_code |
| GET | `/admin/requests` | JWT + Admin | Danh sách yêu cầu |
| POST | `/admin/grant` | JWT + Admin | Cấp/gia hạn plan tay |

## Dùng planGuard trong route

```js
import { planGuard } from '../middleware/planGuard.js'; // features/plans
import { incrementUsage } from '../services/usageService.js';

// Quota: check daily limit từ config/plans.js (không tăng count ở đây)
router.post('/', planGuard('listing', 'both'), listingController.create);

// Sau khi tạo thành công, tăng usage:
await incrementUsage(req.user.id, 'listing', 'day');

// Feature flag / giới hạn non-quota (vd số ảnh tối đa):
router.post('/', planGuard('image.max'), uploadController.upload);
```

## Điểm chỉnh khi bóc (so với app nguồn)

- **Guard key đồng bộ config**: app nguồn lookup `listing.day`/`listing.month`
  nhưng config định nghĩa `listing.daily`/`listing.monthly` → guard không chặn
  được quota. Bản boilerplate lookup đúng khóa config và map `daily→day`,
  `monthly→month` cho bảng `plan_usage`.
- **Promo code (mã KM) đã cắt**: `createUpgradeRequest` bỏ giảm giá theo mã KM.
  Khi cần, bóc feature `promos` (promoCodeService + bảng `promo_codes`) và nối
  vào chỗ TODO đánh dấu trong `planService.js`; cột `original_amount`/
  `discount_amount` trong `plan_upgrade_requests` đã có sẵn.
- **SePay webhook**: `markUpgradeRequestPaid(refCode, sepayTransactionId)` vẫn có
  trong service — gọi từ webhook SePay (như feature `payment/webhookRoutes.js`),
  sau khi log giao dịch và khớp `ref_code`.

## Migrations

`database/migrations/012_create_plans_tables.sql` — tạo `plans`,
`user_subscriptions`, `user_plan_state`, `plan_upgrade_requests`, `plan_usage`
+ seed 4 gói. `user_id` dùng INTEGER (khớp `users.id` SERIAL của boilerplate).
`is_admin` cho route admin: migration `010`.
