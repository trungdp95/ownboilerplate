import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/constants/app_sizes.dart';
import '../indicators/loading_indicator.dart';

class AppButton extends StatelessWidget {
  final String label;
  final VoidCallback? onPressed;
  final bool isLoading;
  final bool fullWidth;
  final Color? backgroundColor;
  final Color? textColor;

  /// Biến thể viền (nút phụ, VD "Xuất kho", "Nhân bản") — lấy màu nền/viền/
  /// chữ theo đúng theme hiện tại (dark dùng mã màu cố định riêng, light lấy
  /// từ `ShadTheme.of(context).colorScheme`), KHÔNG hardcode
  /// `Colors.white`/`AppColors.surface` như trước — nơi gọi cần biến thể
  /// này CHỈ cần truyền `outline: true`, không tự truyền
  /// `backgroundColor`/`textColor` nữa.
  final bool outline;

  /// Nhãn phím tắt hiển thị cạnh label (VD: "F10") — thuần hiển thị, không
  /// tự đăng ký phím; nơi gọi tự wire `CallbackShortcuts`/`Shortcuts` và
  /// truyền cùng 1 label cho khớp.
  final String? shortcutLabel;

  const AppButton({
    super.key,
    required this.label,
    this.onPressed,
    this.isLoading = false,
    this.fullWidth = true,
    this.backgroundColor,
    this.textColor,
    this.outline = false,
    this.shortcutLabel,
  });

  @override
  Widget build(BuildContext context) {
    final colorScheme = ShadTheme.of(context).colorScheme;
    final isDark = ThemeProvider.of(context).isDark;
    final isDisabled = onPressed == null && !isLoading;

    late final Color bg;
    late final Color hoverBg;
    late final Color fg;
    Color? borderColor;

    if (isDark) {
      // Mã màu Button riêng cho DARK THEME (yêu cầu cụ thể) — 3 trạng thái
      // Default/Loading/Disabled tách biệt hoàn toàn, không suy ra từ
      // `colorScheme` chung (khác hẳn `ShadButton` — đây là widget Material
      // tự viết nên phải tự set đủ, xem `AppColors` mục "riêng cho
      // Button/ActionButtonCard").
      if (isLoading) {
        bg = AppColors.darkEmeraldMuted;
        hoverBg = AppColors.darkEmeraldMuted;
        fg = AppColors.darkEmeraldText;
      } else if (isDisabled) {
        bg = AppColors.darkBtnDisabledBg;
        hoverBg = AppColors.darkBtnDisabledBg;
        fg = AppColors.darkBtnDisabledText;
        borderColor = AppColors.darkBtnDisabledBorder;
      } else if (outline) {
        bg = AppColors.darkBtnSecondaryBg;
        hoverBg = AppColors.darkBtnSecondaryHover;
        fg = textColor ?? AppColors.darkBtnText;
        borderColor = AppColors.darkBtnSecondaryHover;
      } else {
        bg = backgroundColor ?? AppColors.darkBtnPrimaryBg;
        hoverBg = AppColors.darkBtnPrimaryHover;
        fg = textColor ?? Colors.white;
      }
    } else {
      // Light theme — giữ nguyên hành vi cũ (chưa có yêu cầu mã màu riêng).
      bg = outline ? colorScheme.secondary : (backgroundColor ?? colorScheme.primary);
      hoverBg = bg;
      fg = textColor ?? (outline ? colorScheme.primary : colorScheme.primaryForeground);
      borderColor = outline ? colorScheme.border : null;
    }

    return SizedBox(
      width: fullWidth ? double.infinity : null,
      height: 48,
      child: ElevatedButton(
        onPressed: isLoading ? null : onPressed,
        style: ButtonStyle(
          elevation: const WidgetStatePropertyAll(0),
          shape: WidgetStatePropertyAll(
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppSizes.radiusMd)),
          ),
          side: borderColor == null ? null : WidgetStatePropertyAll(BorderSide(color: borderColor)),
          foregroundColor: WidgetStatePropertyAll(fg),
          backgroundColor: WidgetStateProperty.resolveWith((states) {
            if (!isDisabled && !isLoading && states.contains(WidgetState.hovered)) {
              return hoverBg;
            }
            return bg;
          }),
        ),
        child: isLoading
            ? SizedBox(
                width: 20,
                height: 20,
                child: LoadingIndicator(size: 20, color: fg),
              )
            : shortcutLabel == null
            ? Text(label)
            : Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(label),
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 5,
                      vertical: 1,
                    ),
                    decoration: BoxDecoration(
                      color: fg.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(AppSizes.radiusXs),
                    ),
                    child: Text(
                      shortcutLabel!,
                      style: AppTextStyles.caption.copyWith(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: fg,
                      ),
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}
