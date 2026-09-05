import 'package:flutter/material.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/constants/app_sizes.dart';

class AppCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry? padding;
  final double? elevation;
  final VoidCallback? onTap;

  const AppCard({
    super.key,
    required this.child,
    this.padding,
    this.elevation,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    // DARK THEME: bỏ hẳn nền trắng cứng `AppColors.surface` — dùng đúng mã
    // màu Card được giao (bg `#111827`, border `#1F2937`, trùng với
    // `AppColors.darkActionCardBg`/`darkActionCardBorder` đã có sẵn).
    final bg = isDark ? AppColors.darkActionCardBg : AppColors.surface;
    final borderColor = isDark ? AppColors.darkActionCardBorder : AppColors.border;

    return Card(
      elevation: elevation ?? (isDark ? 0 : 1),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppSizes.radiusMd),
        side: BorderSide(color: borderColor),
      ),
      color: bg,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppSizes.radiusMd),
        child: Padding(
          padding: padding ?? const EdgeInsets.all(AppSizes.paddingMd),
          child: child,
        ),
      ),
    );
  }
}
