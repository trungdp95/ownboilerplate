import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/constants/app_sizes.dart';

/// Bộ tăng/giảm số lượng (-/ +) có ô số cho phép bấm vào gõ tay trực tiếp.
class QuantityStepper extends StatefulWidget {
  final int quantity;
  final VoidCallback onIncrement;
  final VoidCallback onDecrement;
  final ValueChanged<int> onSetQuantity;
  final double fieldWidth;

  const QuantityStepper({
    super.key,
    required this.quantity,
    required this.onIncrement,
    required this.onDecrement,
    required this.onSetQuantity,
    this.fieldWidth = 32,
  });

  @override
  State<QuantityStepper> createState() => _QuantityStepperState();
}

class _QuantityStepperState extends State<QuantityStepper> {
  late final TextEditingController _controller = TextEditingController(
    text: '${widget.quantity}',
  );
  final FocusNode _focusNode = FocusNode();

  @override
  void didUpdateWidget(covariant QuantityStepper oldWidget) {
    super.didUpdateWidget(oldWidget);
    // Chỉ đồng bộ lại text khi thay đổi đến từ bên ngoài (nút +/-) và
    // người dùng không đang gõ dở, tránh ghi đè input đang nhập tay.
    if (widget.quantity != oldWidget.quantity && !_focusNode.hasFocus) {
      _controller.text = '${widget.quantity}';
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  void _submit() {
    final parsed = int.tryParse(_controller.text);
    if (parsed != null && parsed != widget.quantity) {
      widget.onSetQuantity(parsed);
    }
    // Luôn đồng bộ lại theo giá trị thật sau khi gửi (kể cả khi bị nơi gọi
    // từ chối áp dụng, VD: món đã xác nhận gọi bị chặn giảm số lượng) —
    // tránh ô nhập hiển thị số đã gõ nhưng chưa từng được áp dụng.
    _controller.text = '${widget.quantity}';
  }

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        _StepperButton(icon: Icons.remove, onTap: widget.onDecrement),
        SizedBox(
          width: widget.fieldWidth,
          child: TextField(
            controller: _controller,
            focusNode: _focusNode,
            textAlign: TextAlign.center,
            style: AppTextStyles.bodyMedium.copyWith(
              color: isDark ? AppColors.darkBtnPrimaryBg : null,
              fontWeight: FontWeight.w600,
            ),
            keyboardType: TextInputType.number,
            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
            decoration: const InputDecoration(
              isDense: true,
              contentPadding: EdgeInsets.symmetric(vertical: 4),
              border: InputBorder.none,
            ),
            onSubmitted: (_) => _submit(),
            onTapOutside: (_) {
              _focusNode.unfocus();
              _submit();
            },
          ),
        ),
        _StepperButton(icon: Icons.add, onTap: widget.onIncrement),
      ],
    );
  }
}

class _StepperButton extends StatefulWidget {
  final IconData icon;
  final VoidCallback onTap;

  const _StepperButton({required this.icon, required this.onTap});

  @override
  State<_StepperButton> createState() => _StepperButtonState();
}

class _StepperButtonState extends State<_StepperButton> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    // DARK THEME: xoá hẳn nền trắng cứng (`AppColors.background`) từng dùng
    // chung cho cả 2 theme — bg/hover/border/icon riêng theo mã màu được
    // giao, KHÔNG dùng chung `AppColors.background`/`textSecondary` nữa.
    final bg = isDark
        ? (_hovered ? AppColors.darkBtnSecondaryHover : AppColors.darkBtnSecondaryBg)
        : AppColors.background;
    final borderColor = isDark ? AppColors.darkBtnSecondaryHover : null;
    final iconColor = isDark ? AppColors.darkBtnText : AppColors.textSecondary;

    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      cursor: SystemMouseCursors.click,
      child: Material(
        color: bg,
        borderRadius: BorderRadius.circular(AppSizes.radiusSm),
        child: InkWell(
          onTap: widget.onTap,
          borderRadius: BorderRadius.circular(AppSizes.radiusSm),
          child: Container(
            padding: const EdgeInsets.all(4),
            decoration: borderColor == null
                ? null
                : BoxDecoration(
                    borderRadius: BorderRadius.circular(AppSizes.radiusSm),
                    border: Border.all(color: borderColor),
                  ),
            child: Icon(widget.icon, size: 14, color: iconColor),
          ),
        ),
      ),
    );
  }
}
