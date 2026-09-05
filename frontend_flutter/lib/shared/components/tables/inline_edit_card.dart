import 'package:flutter/material.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/constants/app_sizes.dart';
import '../../../core/theme/app_text_styles.dart';

class InlineEditCard extends StatefulWidget {
  final String initialName;
  final ValueChanged<String> onSubmitted;
  final VoidCallback? onDelete;
  final double width;

  const InlineEditCard({
    super.key,
    required this.initialName,
    required this.onSubmitted,
    this.onDelete,
    this.width = 160,
  });

  @override
  State<InlineEditCard> createState() => _InlineEditCardState();
}

class _InlineEditCardState extends State<InlineEditCard> {
  late TextEditingController _ctrl;
  late FocusNode _focus;

  @override
  void initState() {
    super.initState();
    _ctrl = TextEditingController(text: widget.initialName);
    _focus = FocusNode();
    WidgetsBinding.instance.addPostFrameCallback((_) => _focus.requestFocus());
  }

  @override
  void dispose() {
    _ctrl.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _finish() {
    final value = _ctrl.text.trim();
    if (value.isNotEmpty) {
      widget.onSubmitted(value);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final surface = isDark ? AppColors.darkSurface : AppColors.surface;
    final textColor = isDark ? AppColors.darkTextPrimary : AppColors.textPrimary;
    return Container(
      width: widget.width,
      decoration: BoxDecoration(
        color: surface,
        borderRadius: BorderRadius.circular(AppSizes.radiusMd),
        border: Border.all(color: AppColors.primary, width: 2),
      ),
      child: Padding(
        padding: const EdgeInsets.all(AppSizes.paddingSm),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: _ctrl,
              focusNode: _focus,
              style: AppTextStyles.titleMedium.copyWith(color: textColor),
              decoration: const InputDecoration(
                isDense: true,
                contentPadding: EdgeInsets.symmetric(horizontal: 4, vertical: 4),
                border: OutlineInputBorder(),
              ),
              onSubmitted: (_) => _finish(),
              onTapOutside: (_) => _finish(),
            ),
            if (widget.onDelete != null) ...[
              const SizedBox(height: 4),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  IconButton(
                    icon: const Icon(Icons.delete_outline, size: 18, color: AppColors.error),
                    onPressed: widget.onDelete,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
