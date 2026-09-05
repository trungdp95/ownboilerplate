import 'package:flutter/material.dart';
import '../../../core/constants/app_sizes.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';

/// Header dùng chung cho các dialog dạng `Dialog` tự vẽ (không phải
/// `ShadDialog`/`AlertDialog`) — tiêu đề + nút đóng, viền dưới. Dùng cho mọi
/// dialog kiểu "form lớn" như thanh toán, chuyển/gộp bàn, tách bill... thay
/// vì mỗi dialog tự viết lại 1 class `_Header` riêng.
class AppDialogHeader extends StatelessWidget {
  final String title;
  final VoidCallback? onClose;

  const AppDialogHeader({super.key, required this.title, this.onClose});

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final border = isDark ? AppColors.darkBorder : AppColors.border;
    final textPrimary = isDark ? AppColors.darkTextPrimary : AppColors.textPrimary;
    final iconColor = isDark ? AppColors.darkTextSecondary : AppColors.textSecondary;
    return Container(
      padding: const EdgeInsets.fromLTRB(
        AppSizes.paddingMd,
        AppSizes.paddingMd,
        AppSizes.paddingSm,
        AppSizes.paddingMd,
      ),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: border)),
      ),
      child: Row(
        children: [
          Text(title, style: AppTextStyles.titleLarge.copyWith(color: textPrimary)),
          const Spacer(),
          IconButton(
            icon: Icon(Icons.close_rounded, color: iconColor),
            onPressed: onClose ?? () => Navigator.pop(context),
          ),
        ],
      ),
    );
  }
}
