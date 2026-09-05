import 'package:flutter/material.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/constants/app_sizes.dart';

/// Trạng thái rỗng dùng chung — nội dung trống (chưa có dữ liệu) hoặc tìm
/// kiếm/lọc không ra kết quả. Component thuần, chỉ phụ thuộc Core theo
/// `.ai-rules.md` (không import Model/Repository/feature nào).
class EmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? message;
  final Widget? action;

  const EmptyState({
    super.key,
    this.icon = Icons.inbox_outlined,
    required this.title,
    this.message,
    this.action,
  });

  /// Biến thể sẵn dùng cho ô tìm kiếm/bộ lọc không ra kết quả.
  factory EmptyState.noResults({String? message}) {
    return EmptyState(
      icon: Icons.search_off_rounded,
      title: 'Không tìm thấy kết quả phù hợp',
      message: message ?? 'Thử từ khóa hoặc bộ lọc khác.',
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final iconColor = isDark ? AppColors.darkBtnDisabledText : AppColors.textHint;
    final messageColor = isDark ? AppColors.darkBtnGhostText : null;
    final titleColor = isDark ? AppColors.darkTextPrimary : null;

    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSizes.paddingLg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 64, color: iconColor),
            const SizedBox(height: AppSizes.paddingMd),
            Text(
              title,
              style: AppTextStyles.titleMedium.copyWith(color: titleColor),
              textAlign: TextAlign.center,
            ),
            if (message != null) ...[
              const SizedBox(height: AppSizes.paddingXs),
              Text(
                message!,
                style: AppTextStyles.bodyMedium.copyWith(color: messageColor),
                textAlign: TextAlign.center,
              ),
            ],
            if (action != null) ...[
              const SizedBox(height: AppSizes.paddingLg),
              action!,
            ],
          ],
        ),
      ),
    );
  }
}
