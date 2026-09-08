# Node.js Boilerplate — Status

> Phạm vi: backend Node.js/Express và frontend Next.js.
> Cập nhật: 2026-09-06.

## Backend đã có

- Auth: đăng ký, đăng nhập, xác minh email, quên/đặt lại mật khẩu, refresh token, logout và Google OAuth.
- Payment: tạo yêu cầu chuyển khoản SePay, webhook và kiểm tra trạng thái.
- Notifications: lưu DB, unread/read-all/delete, device token, FCM push và Socket.io realtime.
- Plans: subscription, quota/usage và middleware guard theo cấu hình.
- Upload ảnh async: Multer, BullMQ/Redis, Sharp, Cloudinary, `temp_id`, attach handler và cleanup job.
- Profile/account: public/private profile, sửa thông tin, đổi mật khẩu/email, revoke session và soft delete.
- I18n static: catalog JSON nạp vào RAM; DB chỉ lưu ngôn ngữ người dùng.
- Messages 1-1: conversation, pagination, unread/read receipt, sender-only delete, typing và realtime Socket.io.
- Database: script `npm run migrate`, theo dõi `schema_migrations`, migrations tuần tự `001`–`016`.
- Core: PostgreSQL migrations, JWT middleware, rate limit, error handler, Socket.io presence và Redis adapter tùy chọn.

## Frontend đã có

- Auth theo 3 lớp: hooks, container và UI component.
- Notifications hoàn chỉnh: REST, Socket.io realtime, FCM tùy chọn, filter, optimistic read/delete và rollback.
- Google Analytics 4 tùy chọn: tự track App Router page views, tắt ở localhost và hỗ trợ custom events.
- I18n static: JSON bundle sẵn, đổi ngôn ngữ tức thì; DB chỉ đồng bộ preference chạy nền.
- Route thật: `/notifications`; route xem UI không cần backend: `/notifications/demo`.
- Payment hiện mới có hook/service/types, chưa có UI hoàn chỉnh.
- Shared components và playground tại `/playground`; đã thêm Button, FormField, OTP, password strength, Accordion, Toast, CountdownTimer, ChatBubble và TypingIndicator.
- Tab `Feature Flows` biểu diễn bằng mock các luồng Upload, Profile, Messages, Plans, Notifications, I18n và trạng thái tích hợp GA4.
- Messages, Profile và Upload đã có UI mock cơ bản trong playground; chưa có feature frontend gọi API thật.
- Build Next.js đã chạy thành công.

## Còn thiếu / gap chính

- Upload mới có UI mock trong playground; chưa có hook/service gọi API upload thật.
- Profile/account mới có form mock; chưa nối API profile thật.
- Chưa có blocks/privacy; message đã chừa integration point để gắn policy này.
- Payment có demo tạo/hủy request và chọn plan mock; chưa có QR, lịch sử giao dịch và màn production.
- Backend có nhiều feature nhưng chưa có test tích hợp đầy đủ với PostgreSQL/Redis/Cloudinary thật.
- Auth model cũ vẫn còn một số `TODO` truy vấn DB; vì vậy chưa xác nhận được luồng E2E đăng nhập → profile/messages trên database thật.
- Message backend đã qua syntax check; migration `016` chưa được chạy trên PostgreSQL thật trong lượt này.

## Đề xuất bóc tiếp

1. **Upload frontend**: `useImageUpload`, picker/preview/progress, poll trạng thái và attach; có chế độ đơn giản khi chưa cấu hình Redis/Cloudinary.
2. **Profile/account frontend**: xem/sửa tên, bio, avatar, đổi mật khẩu/email và vô hiệu hóa tài khoản.
3. **Blocks/privacy backend**: block/unblock/list/check và gắn policy vào message/notification.
4. **Messages 1-1 frontend**: danh sách thread, realtime, typing, unread và optimistic send.
5. **List/filter/pagination**: helper generic cho backend và component/hook dùng chung ở frontend.

## Chạy giao diện

```bash
cd /home/trungdp95/boilerplate/frontend
npm run dev -- -p 3100
```

Mở `http://localhost:3100/notifications/demo` hoặc `http://localhost:3100/playground`.
