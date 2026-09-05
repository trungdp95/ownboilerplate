import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../../../core/theme/app_text_styles.dart';

/// Tooltip dùng chung toàn app — hiện [message] khi hover vào [child], sau
/// [waitDuration]. Dùng thay cho việc tự viết tooltip rải rác từng màn hình.
///
/// Bọc thẳng `Tooltip` gốc của Flutter (KHÔNG dùng `ShadTooltip` của
/// shadcn_ui — hover của nó phụ thuộc `ShadMouseAreaSurface`, chỉ hoạt động
/// đúng bên trong `ShadApp`, im lặng không hiện gì trong app này (dùng
/// `MaterialApp` thuần); và KHÔNG tự dựng bằng `CompositedTransformFollower`
/// — `Overlay` của Flutter cấp constraint TIGHT full màn hình cho nội dung
/// không dùng `Positioned` (như `StackFit.expand`), mà
/// `CompositedTransformFollower`/`RenderProxyBox` không tự nới lỏng cho
/// con, khiến tooltip bị ép giãn to bằng cả màn hình). `Tooltip` gốc tự xử
/// lý đúng bài toán định vị + kích thước này, chỉ cần style lại theo
/// [ShadTheme] hiện tại cho khớp theme sáng/tối.
///
/// Ví dụ: gợi ý "Nhấp đúp để sửa tên" khi hover vào 1 thẻ có thể đổi tên
/// trong chế độ sửa (xem `FloorTabBar`).
class AppTooltip extends StatelessWidget {
  final String message;
  final Widget child;
  final Duration waitDuration;

  const AppTooltip({
    super.key,
    required this.message,
    required this.child,
    this.waitDuration = const Duration(milliseconds: 400),
  });

  @override
  Widget build(BuildContext context) {
    final colors = ShadTheme.of(context).colorScheme;
    return Tooltip(
      message: message,
      waitDuration: waitDuration,
      textStyle: AppTextStyles.caption.copyWith(color: colors.popoverForeground),
      decoration: BoxDecoration(
        color: colors.popover,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: colors.border),
      ),
      child: child,
    );
  }
}
