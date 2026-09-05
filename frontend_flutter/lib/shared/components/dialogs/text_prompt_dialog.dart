import 'package:flutter/material.dart';
import '../buttons/shad_button_variants.dart';
import '../../../core/constants/app_sizes.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import 'app_dialog_header.dart';

/// Dialog yêu cầu nhập 1 đoạn text bắt buộc (VD: lý do huỷ bàn) trước khi
/// xác nhận 1 thao tác. Nút xác nhận chỉ bật khi đã nhập nội dung. Trả về
/// text đã nhập (trim) khi bấm xác nhận, hoặc `null` khi huỷ.
class TextPromptDialog extends StatefulWidget {
  final String title;
  final String description;
  final String hintText;
  final String confirmLabel;

  const TextPromptDialog({
    super.key,
    required this.title,
    required this.description,
    this.hintText = '',
    this.confirmLabel = 'Xác nhận',
  });

  static Future<String?> show(
    BuildContext context, {
    required String title,
    required String description,
    String hintText = '',
    String confirmLabel = 'Xác nhận',
  }) {
    return showDialog<String>(
      context: context,
      builder: (_) => TextPromptDialog(
        title: title,
        description: description,
        hintText: hintText,
        confirmLabel: confirmLabel,
      ),
    );
  }

  @override
  State<TextPromptDialog> createState() => _TextPromptDialogState();
}

class _TextPromptDialogState extends State<TextPromptDialog> {
  final _textController = TextEditingController();

  @override
  void dispose() {
    _textController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final surface = isDark ? AppColors.darkSurface : AppColors.surface;
    final textSecondary = isDark ? AppColors.darkTextSecondary : AppColors.textSecondary;
    return Dialog(
      backgroundColor: surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppSizes.radiusLg),
      ),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AppDialogHeader(title: widget.title),
            Padding(
              padding: const EdgeInsets.all(AppSizes.paddingMd),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(widget.description, style: AppTextStyles.bodyMedium.copyWith(color: textSecondary)),
                  const SizedBox(height: AppSizes.paddingMd),
                  TextField(
                    controller: _textController,
                    autofocus: true,
                    maxLines: 3,
                    onChanged: (_) => setState(() {}),
                    decoration: InputDecoration(
                      hintText: widget.hintText,
                      border: const OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: AppSizes.paddingSm),
                  Row(
                    children: [
                      ShadButtonVariants.ghost(
                        onPressed: () => Navigator.pop(context),
                        label: 'Huỷ',
                      ),
                      const Spacer(),
                      ShadButtonVariants.primary(
                        onPressed: _textController.text.trim().isEmpty
                            ? null
                            : () => Navigator.pop(
                                context,
                                _textController.text.trim(),
                              ),
                        label: widget.confirmLabel,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
