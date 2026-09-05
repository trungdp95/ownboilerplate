import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/constants/app_sizes.dart';

class ActionButtonCard extends StatefulWidget {
  final IconData icon;
  final String label;
  final VoidCallback? onTap;
  final Color? color;

  /// Nhãn phím tắt hiển thị dưới label (VD: "F9") — thuần hiển thị, không
  /// tự đăng ký phím; nơi gọi tự wire `CallbackShortcuts`/`Shortcuts` và
  /// truyền cùng 1 label cho khớp.
  final String? shortcutLabel;

  const ActionButtonCard({
    super.key,
    required this.icon,
    required this.label,
    this.onTap,
    this.color,
    this.shortcutLabel,
  });

  @override
  State<ActionButtonCard> createState() => _ActionButtonCardState();
}

class _ActionButtonCardState extends State<ActionButtonCard> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final colorScheme = ShadTheme.of(context).colorScheme;
    final isDark = ThemeProvider.of(context).isDark;
    final color = widget.color ?? colorScheme.primary;
    final enabled = widget.onTap != null;

    // DARK THEME: mã màu cố định theo yêu cầu (bg #111827, hover #1F2937,
    // border #1F2937 / active #10B981, text #F8FAFC) — KHÔNG dùng
    // `colorScheme.card`/`border` chung nữa (từng khiến nút này hiện nền
    // trắng khi thiếu cấu hình theme, xem lịch sử sửa). Light theme giữ
    // nguyên hành vi cũ (tint theo `color` riêng của từng nút).
    final bgColor = isDark
        ? (_hovered && enabled ? AppColors.darkActionCardHoverBg : AppColors.darkActionCardBg)
        : (_hovered && enabled ? color.withValues(alpha: 0.08) : colorScheme.card);
    final borderColor = isDark
        ? (_hovered && enabled ? AppColors.darkBtnPrimaryBg : AppColors.darkActionCardBorder)
        : (_hovered && enabled ? color : colorScheme.border);
    final textColor = isDark ? AppColors.darkBtnText : colorScheme.foreground;

    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      cursor: enabled ? SystemMouseCursors.click : SystemMouseCursors.basic,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: widget.onTap,
          borderRadius: BorderRadius.circular(AppSizes.radiusMd),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 150),
            width: double.infinity,
            padding: const EdgeInsets.symmetric(
              vertical: AppSizes.paddingXs,
              horizontal: AppSizes.paddingXs,
            ),
            decoration: BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(AppSizes.radiusMd),
              border: Border.all(color: borderColor),
            ),
            // Ô lưới action có kích thước cố định (childAspectRatio: 1) —
            // FittedBox tự thu nhỏ toàn bộ nội dung khi không đủ chỗ theo
            // chiều cao (VD: label rớt xuống 2 dòng + có thêm nhãn phím
            // tắt) thay vì tràn khỏi ô. `SizedBox(width: 62)` giữ cho Text
            // vẫn wrap ở chiều rộng cố định trước khi FittedBox đo/co giãn
            // — nếu không, FittedBox đo con với chiều rộng vô hạn khiến
            // label luôn thành 1 dòng dài rồi bị thu nhỏ quá mức.
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: SizedBox(
                width: 62,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      widget.icon,
                      size: 20,
                      color: enabled ? color : colorScheme.mutedForeground,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      widget.label,
                      textAlign: TextAlign.center,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.label.copyWith(
                        fontSize: 12,
                        color: enabled ? textColor : colorScheme.mutedForeground,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    if (widget.shortcutLabel != null) ...[
                      const SizedBox(height: 2),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 5,
                          vertical: 1,
                        ),
                        decoration: BoxDecoration(
                          color: enabled
                              ? color.withValues(alpha: 0.12)
                              : colorScheme.muted,
                          borderRadius: BorderRadius.circular(
                            AppSizes.radiusXs,
                          ),
                        ),
                        child: Text(
                          widget.shortcutLabel!,
                          style: AppTextStyles.caption.copyWith(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            color: enabled ? color : colorScheme.mutedForeground,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
