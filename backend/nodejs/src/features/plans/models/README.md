# Plans Models

Directory chứa database models cho feature plans.

## Implementation Required

Giống feature `payment`, các câu query DB hiện nằm trong `services/planService.js`
(queries phức tạp có transaction) và `services/usageService.js` (atomic upsert).
Bạn có thể giữ nguyên hoặc tách model:

## Suggested Model Structure

- `planModel.js` — truy vấn `plans`, `user_plan_state`, `user_subscriptions`, `plan_upgrade_requests`
- `usageModel.js` — truy vấn `plan_usage`

## Example Model File

```javascript
// usageModel.js
export async function findUsage(db, userId, guardKey, period, periodKey) {
  const result = await db.query(
    `SELECT count FROM plan_usage
     WHERE user_id = $1 AND guard_key = $2 AND period = $3 AND period_key = $4`,
    [userId, guardKey, period, periodKey]
  );
  return result.rows[0]?.count ?? 0;
}
```
