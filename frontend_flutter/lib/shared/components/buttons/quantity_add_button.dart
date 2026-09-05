import 'package:flutter/material.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/constants/app_sizes.dart';

/// Nút "+" thêm món kèm số lượng hiện tại — dùng trong cả [MenuItemCard]
/// (dạng list) và [MenuItemGridCard] (dạng card) để tránh lặp code.
class QuantityAddButton extends StatefulWidget {
  final int quantity;
  final bool disabled;
  final VoidCallback? onAdd;

  const QuantityAddButton({
    super.key,
    required this.quantity,
    this.disabled = false,
    this.onAdd,
  });

  @override
  State<QuantityAddButton> createState() => _QuantityAddButtonState();
}

class _QuantityAddButtonState extends State<QuantityAddButton> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;

    if (widget.disabled) {
      // "Hết món" — màu trung tính `#64748B` (không dùng đỏ báo lỗi, đây là
      // trạng thái hết hàng bình thường chứ không phải lỗi thao tác).
      return Text(
        'Hết món',
        style: AppTextStyles.caption.copyWith(
          color: isDark ? AppColors.darkInputPlaceholder : AppColors.textHint,
        ),
      );
    }

    final accentColor = isDark ? AppColors.darkBtnPrimaryBg : AppColors.primary;
    final bg = isDark
        ? (_hovered ? AppColors.darkBtnSecondaryHover : AppColors.darkBtnSecondaryBg)
        : (widget.quantity > 0 ? AppColors.primary.withValues(alpha: 0.1) : Colors.transparent);
    final borderColor = isDark
        ? AppColors.darkBtnSecondaryHover
        : (widget.quantity > 0 ? AppColors.primary : AppColors.border);
    final iconColor = isDark
        ? accentColor
        : (widget.quantity > 0 ? AppColors.primary : AppColors.textSecondary);

    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      cursor: SystemMouseCursors.click,
      child: Material(
        color: bg,
        borderRadius: BorderRadius.circular(AppSizes.radiusSm),
        child: InkWell(
          onTap: widget.onAdd,
          borderRadius: BorderRadius.circular(AppSizes.radiusSm),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppSizes.radiusSm),
              border: Border.all(color: borderColor),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.add, size: 14, color: iconColor),
                if (widget.quantity > 0) ...[
                  const SizedBox(width: 4),
                  Text(
                    '${widget.quantity}',
                    style: AppTextStyles.caption.copyWith(color: accentColor, fontWeight: FontWeight.w700),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
