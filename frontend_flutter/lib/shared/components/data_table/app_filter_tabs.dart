import 'package:flutter/material.dart';

import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/constants/app_sizes.dart';

/// Dải tab dạng chip để lọc dữ liệu (VD: "Tất cả · Đang xử lý · Hoàn
/// thành") — khác [AppTabs] (mỗi tab có `content` riêng, dùng để CHUYỂN
/// MÀN HÌNH con); component này chỉ phát ra `value` đang chọn, không tự
/// quản lý content — dùng làm 1 trong các filter ghép vào
/// [AppTableToolbar] phía trên bảng.
class AppFilterTabs<T> extends StatelessWidget {
  final T value;
  final ValueChanged<T> onChanged;
  final List<(T value, String label)> tabs;

  /// Widget phụ đặt cuối hàng chip, VD nút "+ Thêm tab" (dùng ở dialog
  /// nhiều tab có thể tạo tab mới, xem `receive_stock_dialog.dart`).
  final Widget? trailing;

  const AppFilterTabs({
    super.key,
    required this.value,
    required this.onChanged,
    required this.tabs,
    this.trailing,
  });

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        for (final tab in tabs)
          _Chip(
            label: tab.$2,
            isActive: tab.$1 == value,
            onTap: () => onChanged(tab.$1),
          ),
        if (trailing != null) trailing!,
      ],
    );
  }
}

class _Chip extends StatelessWidget {
  final String label;
  final bool isActive;
  final VoidCallback onTap;

  const _Chip({required this.label, required this.isActive, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;

    // DARK THEME: filter chip "Selected" fill ĐẶC (bg/border emerald, chữ
    // trắng) theo mã màu được giao — khác hẳn light theme (chỉ tint nhạt).
    final bg = isDark
        ? (isActive ? AppColors.darkBtnPrimaryBg : AppColors.darkBtnSecondaryBg)
        : (isActive ? AppColors.primary.withValues(alpha: 0.1) : Colors.transparent);
    final borderColor = isDark
        ? (isActive ? AppColors.darkBtnPrimaryBg : AppColors.darkBtnSecondaryHover)
        : (isActive ? AppColors.primary : AppColors.border);
    final textColor = isDark
        ? (isActive ? Colors.white : AppColors.darkBtnGhostText)
        : (isActive ? AppColors.primary : AppColors.textSecondary);

    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(AppSizes.radiusSm),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppSizes.radiusSm),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppSizes.radiusSm),
            border: Border.all(color: borderColor),
          ),
          child: Text(
            label,
            style: AppTextStyles.label.copyWith(
              color: textColor,
              fontWeight: isActive ? FontWeight.w700 : FontWeight.w500,
            ),
          ),
        ),
      ),
    );
  }
}
