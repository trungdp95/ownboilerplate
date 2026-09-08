# Inventory chức năng backend QuẹtNhà

> Nguồn khảo sát: `backend/server.js`, `backend/routes`, `backend/controllers` và `backend/services`.
> Cập nhật: 2026-09-06. “Có” nghĩa là đã có route hoặc implementation trong dự án gốc, chưa đảm bảo đã production-ready.

## 1. Auth và tài khoản

- Đăng ký, đăng nhập bằng email/username/số điện thoại.
- Google One Tap, authorization code và hoàn thiện hồ sơ Google lần đầu.
- JWT access token, refresh token rotation và logout.
- Xác minh email, gửi lại email xác minh.
- Quên mật khẩu, xác minh OTP và đặt lại mật khẩu.
- Lấy tài khoản hiện tại, ghi lịch sử đăng nhập và chặn tài khoản `BANNED`.

## 2. Hồ sơ và social graph

- Tìm kiếm, xem và cập nhật hồ sơ người dùng.
- Public profile theo UUID hoặc slug.
- Upload avatar.
- Follow/unfollow, followers và following.
- Block/unblock, danh sách và kiểm tra trạng thái block.

## 3. Bất động sản

- CRUD tin bất động sản, xem bằng ID hoặc short slug.
- Search, filter, feed, geo feed và tìm gần vị trí.
- Cập nhật tọa độ và xem lịch sử giá.
- Like, save, kiểm tra trạng thái, danh sách liked/saved.
- Thuộc tính động và vị trí chi tiết.
- So sánh và lưu bộ so sánh bất động sản.

## 4. Bài viết và social feed

- CRUD bài viết, feed cá nhân và explore.
- Like, share, save và bình luận bài viết.
- Feed distribution và công cụ mô phỏng phân phối.
- Hashtag trending, tìm kiếm và bài viết theo hashtag.
- Ghi interaction, thống kê entity, trending và lịch sử tương tác.

## 5. Bình luận, review, report và feedback

- Bình luận bất động sản, danh sách và xóa.
- Review bất động sản theo property/user.
- Rating môi giới và thống kê điểm.
- Tạo, xem, cập nhật và xử lý report.
- Feedback có ảnh; admin xem và xử lý.

## 6. Messages realtime

- Hội thoại 1-1, danh sách conversation và thread có phân trang.
- Gửi, xóa một hoặc nhiều tin nhắn, unread và đánh dấu đã đọc.
- Socket.io: gửi/nhận tin, typing, online/offline, heartbeat và user room.

## 7. Notifications và push

- Notification trong DB, phân trang và unread count.
- Đánh dấu một/tất cả đã đọc và xóa.
- Realtime qua Socket.io và push qua Firebase Cloud Messaging.
- Đăng ký/liệt kê/hủy device token, xóa token FCM chết.
- Bỏ push message khi người nhận đang mở màn hình chat.

## 8. Upload và media

- Upload ảnh bất động sản, dự án, avatar và giấy tờ KYC.
- Upload video và xóa ảnh bất động sản.
- Validate MIME/dung lượng; lưu local hoặc Cloudinary theo cấu hình.

## 9. Video ngắn và stories

- Feed, chi tiết, CRUD video theo user/property.
- Like, save, comment và ghi lượt xem video.
- Tạo/xóa story, feed theo người follow và story theo user.
- Ghi lượt xem, danh sách viewer và gửi notification cho follower.

## 10. Swipe và matching

- Swipe deck, ghi action và thống kê.
- Buyer/seller matches.
- Đăng ký, liệt kê và gỡ listing khỏi swipe.
- Lưu swipe cho khách chưa đăng nhập.

## 11. Search và recommendation

- Recommendation cá nhân, lịch sử và bất động sản tương tự.
- Unified search và tích hợp Meilisearch.
- Saved search: CRUD và chạy lại để lấy kết quả phù hợp.

## 12. Appointments

- Đặt lịch xem bất động sản và kiểm tra trùng thời gian.
- Danh sách, chi tiết và lịch theo bất động sản.
- Xác nhận, từ chối, hoàn thành hoặc hủy lịch.

## 13. Inquiries và leads

- Gửi yêu cầu liên hệ, danh sách đã gửi/nhận, đọc và đóng inquiry.
- Theo dõi lead khi khách liên hệ môi giới.
- Danh sách, chi tiết hành vi, thống kê và cảnh báo lead.

## 14. KYC

- Gửi và xem hồ sơ KYC của bản thân.
- Phục vụ ảnh KYC có xác thực.
- Admin xem, duyệt hoặc từ chối hồ sơ.

## 15. Agency và broker demand

- CRUD agency và quản lý thành viên.
- CRUD nhu cầu môi giới và danh sách nhu cầu của bản thân.

## 16. Dự án bất động sản

- Danh sách, chi tiết theo slug, map và map pins.
- CRUD, bulk update, import và quy trình submission/admin review.
- Quản lý chủ đầu tư, ngân hàng và gói vay.
- Ảnh dự án, sắp xếp ảnh, unit type và ảnh theo unit type.
- Cache và ghi system event cho import/bulk update/review.

## 17. Q&A

- CRUD, list, detail, mine, saved và closed questions.
- View, vote, save và chọn câu trả lời tốt nhất.
- CRUD/vote answers.
- Topics, popular questions và leaderboard.

## 18. Virtual tour và AI chat

- Tạo/xóa/xem virtual tour theo bất động sản và ghi lượt xem.
- CRUD phiên AI chat và gửi message.
- Tích hợp Groq/LLM cho tư vấn.

## 19. Payment và wallet

- Xem ví, tạo yêu cầu nạp tiền và lịch sử giao dịch.
- Xác nhận/callback thanh toán, ghép mã tham chiếu và cập nhật số dư.

## 20. Ads

- CRUD campaign, kích hoạt/tạm dừng và xem thống kê.
- Quảng cáo theo placement/feed.
- Ghi impression, click, click limiting và chi phí.

## 21. Locations và i18n

- API tỉnh/thành, quận/huyện, phường/xã bản mới và legacy; có cache.
- Phát hiện ngôn ngữ từ query/profile/header.
- Danh sách ngôn ngữ, translation theo key hoặc toàn bộ.
- Lưu ngôn ngữ người dùng và admin cập nhật translation.

## 22. Analytics và audit

- Internal page-view, visitor session và thời gian ở trang.
- Tổng truy cập, biểu đồ, top pages, visitors và active users.
- Login frequency/chart và biểu đồ user mới.
- System events cho server error/crash và một số hành động admin/import.
- API admin xem analytics và event log.
- Frontend nguồn còn có Google Analytics 4 và Microsoft Clarity.

## 23. Admin

- Dashboard stats/chart.
- Quản lý và vô hiệu hóa user.
- Xác minh tin bất động sản.
- Xử lý report, feedback và project submission.
- Xem analytics và system events.
- Guard quyền admin.

## 24. SEO và hạ tầng

- SSR URL listing/detail phục vụ SEO, sitemap XML và `robots.txt`.
- Slug generation, health check, CORS và static files.
- JWT middleware, rate limiting, cache và global error handler.
- Socket URL discovery và Redis Socket.io multi-instance.
- Welcome card, ticker và debug feed distribution.

## Gợi ý thứ tự bóc backend generic

1. Structured logger, request log và audit events.
2. Hoàn thiện login history.
3. Internal analytics ingestion/reporting có admin guard.
4. Profile/account.
5. Blocks/privacy.
6. Messages 1-1.
7. List/filter/pagination.

Không nên copy nguyên trạng analytics: route admin nguồn có chỗ mount thiếu guard, còn middleware page-view cũ bỏ qua `/api` và chạy trước khi xác thực user.
