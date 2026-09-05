import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';

class ShadButtonVariants {
  static Widget primary({
    required VoidCallback? onPressed,
    required String label,
    Widget? leading,
  }) {
    return ShadButton(
      onPressed: onPressed,
      leading: leading,
      child: Text(label),
    );
  }

  static Widget secondary({
    required VoidCallback? onPressed,
    required String label,
  }) {
    return ShadButton.secondary(
      onPressed: onPressed,
      child: Text(label),
    );
  }

  static Widget outline({
    required VoidCallback? onPressed,
    required String label,
  }) {
    return ShadButton.outline(
      onPressed: onPressed,
      child: Text(label),
    );
  }

  static Widget ghost({
    required VoidCallback? onPressed,
    required String label,
  }) {
    return ShadButton.ghost(
      onPressed: onPressed,
      child: Text(label),
    );
  }

  static Widget destructive({
    required VoidCallback? onPressed,
    required String label,
  }) {
    return ShadButton.destructive(
      onPressed: onPressed,
      child: Text(label),
    );
  }

  static Widget disabled({
    required String label,
  }) {
    return ShadButton(
      enabled: false,
      onPressed: null,
      child: Text(label),
    );
  }

  /// "Profile" — nút phụ có icon dẫn đầu. Theo mã màu dark theme cụ thể:
  /// bg/hover/border trung tính (secondary), icon nhấn emerald riêng biệt
  /// với màu chữ (khác `ShadButton.secondary` mặc định — chữ VÀ icon cùng
  /// 1 màu `foregroundColor`).
  static Widget withLeading({
    required BuildContext context,
    required VoidCallback? onPressed,
    required String label,
    required IconData icon,
  }) {
    final isDark = ThemeProvider.of(context).isDark;
    final iconColor = isDark ? AppColors.darkBtnPrimaryBg : ShadTheme.of(context).colorScheme.primary;
    return ShadButton.secondary(
      onPressed: onPressed,
      leading: Icon(icon, size: 16, color: iconColor),
      child: Text(label),
    );
  }

  static Widget icon({
    required BuildContext context,
    required VoidCallback? onPressed,
    required IconData icon,
  }) {
    final isDark = ThemeProvider.of(context).isDark;
    final iconColor = isDark ? AppColors.darkBtnPrimaryBg : ShadTheme.of(context).colorScheme.primary;
    return ShadIconButton.secondary(
      icon: Icon(icon, size: 18, color: iconColor),
      onPressed: onPressed,
    );
  }
}
