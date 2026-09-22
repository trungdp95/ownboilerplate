# `features/activity/components`

Pending — `activity` chỉ có API tracking + query stats/trending/history, không có UI riêng
trong bản Next.js nguồn (dùng nội bộ bởi feature khác: post/property card gọi
`useTrackActivity` khi render/like/save). Build UI (ví dụ `TrendingList`, `ActivityHistoryList`)
khi có feature cần tới.
