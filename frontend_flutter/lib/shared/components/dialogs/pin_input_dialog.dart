import 'package:flutter/material.dart';
import '../buttons/shad_button_variants.dart';
import '../../../core/constants/app_sizes.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import 'app_dialog_header.dart';

/// Dialog nhập mã PIN xác thực (VD: quản lý/admin duyệt 1 thao tác nhạy
/// cảm như huỷ món). [onVerify] được gọi khi bấm "Xác nhận" — trả `true`
/// nếu PIN đúng, dialog tự đóng và trả `true`; trả `false` thì hiện lỗi và
/// cho nhập lại. Trả `null` khi người dùng bấm Huỷ.
class PinInputDialog extends StatefulWidget {
  final String title;
  final String description;
  final Future<bool> Function(String pin) onVerify;

  const PinInputDialog({
    super.key,
    required this.title,
    required this.description,
    required this.onVerify,
  });

  static Future<bool?> show(
    BuildContext context, {
    required String title,
    required String description,
    required Future<bool> Function(String pin) onVerify,
  }) {
    return showDialog<bool>(
      context: context,
      builder: (_) => PinInputDialog(
        title: title,
        description: description,
        onVerify: onVerify,
      ),
    );
  }

  @override
  State<PinInputDialog> createState() => _PinInputDialogState();
}

class _PinInputDialogState extends State<PinInputDialog> {
  final _pinController = TextEditingController();
  bool _isVerifying = false;
  String? _errorText;

  @override
  void dispose() {
    _pinController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final pin = _pinController.text.trim();
    if (pin.isEmpty) return;
    setState(() {
      _isVerifying = true;
      _errorText = null;
    });
    final isValid = await widget.onVerify(pin);
    if (!mounted) return;
    if (isValid) {
      Navigator.pop(context, true);
    } else {
      setState(() {
        _isVerifying = false;
        _errorText = 'Mã PIN không đúng, vui lòng thử lại.';
      });
    }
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
        constraints: const BoxConstraints(maxWidth: 380),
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
                    controller: _pinController,
                    obscureText: true,
                    autofocus: true,
                    keyboardType: TextInputType.number,
                    maxLength: 6,
                    onSubmitted: (_) => _submit(),
                    decoration: InputDecoration(
                      hintText: 'Mã PIN',
                      errorText: _errorText,
                      counterText: '',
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
                        onPressed: _isVerifying ? null : _submit,
                        label: _isVerifying ? 'Đang kiểm tra...' : 'Xác nhận',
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
