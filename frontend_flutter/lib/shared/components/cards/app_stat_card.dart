import 'package:flutter/material.dart';

import '../../../core/config/theme_provider.dart';
import '../../../core/constants/app_sizes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';

/// Thẻ số liệu tổng quan (VD: "Tổng mặt hàng: 256") — dùng cho hàng KPI ở
/// đầu các màn dashboard/danh sách (Kho SP, báo cáo...). Icon nền màu theo
/// [accentColor] để phân biệt nhanh loại số liệu (cảnh báo dùng màu cam/đỏ).
class AppStatCard extends StatelessWidget {
  final String label;
  final String value;
  final String? caption;
  final IconData icon;
  final Color accentColor;

  const AppStatCard({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
    this.caption,
    this.accentColor = AppColors.primary,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final bg = isDark ? AppColors.darkSurface : AppColors.surface;
    final border = isDark ? AppColors.darkBorder : AppColors.border;
    final textSecondary = isDark ? AppColors.darkTextSecondary : AppColors.textSecondary;
    final textPrimary = isDark ? AppColors.darkTextPrimary : AppColors.textPrimary;

    return Container(
      padding: const EdgeInsets.all(AppSizes.paddingMd),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppSizes.radiusMd),
        border: Border.all(color: border),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(label, style: AppTextStyles.caption.copyWith(color: textSecondary)),
                const SizedBox(height: 6),
                Text(value, style: AppTextStyles.headlineMedium.copyWith(color: textPrimary)),
                if (caption != null) ...[
                  const SizedBox(height: 2),
                  Text(caption!, style: AppTextStyles.caption.copyWith(color: textSecondary)),
                ],
              ],
            ),
          ),
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: accentColor.withValues(alpha: isDark ? 0.2 : 0.1),
              borderRadius: BorderRadius.circular(AppSizes.radiusSm),
            ),
            child: Icon(icon, size: AppSizes.iconMd, color: accentColor),
          ),
        ],
      ),
    );
  }
}
