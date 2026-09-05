import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/constants/app_sizes.dart';

class AppTextField extends StatelessWidget {
  final String? label;
  final String? hint;
  final String? errorText;
  final TextEditingController? controller;
  final ValueChanged<String>? onChanged;
  final bool obscureText;
  final TextInputType keyboardType;
  final String? Function(String?)? validator;
  final Widget? prefixIcon;
  final Widget? suffixIcon;
  final int? maxLines;
  final bool enabled;
  final List<TextInputFormatter>? inputFormatters;
  final TextInputAction? textInputAction;
  final VoidCallback? onEditingComplete;
  final ValueChanged<String>? onSubmitted;
  final int? maxLength;
  final String? counterText;
  final TextAlign textAlign;
  final double? borderRadius;
  final EdgeInsetsGeometry? contentPadding;
  final TextStyle? style;

  const AppTextField({
    super.key,
    this.label,
    this.hint,
    this.errorText,
    this.controller,
    this.onChanged,
    this.obscureText = false,
    this.keyboardType = TextInputType.text,
    this.validator,
    this.prefixIcon,
    this.suffixIcon,
    this.maxLines = 1,
    this.enabled = true,
    this.inputFormatters,
    this.textInputAction,
    this.onEditingComplete,
    this.onSubmitted,
    this.maxLength,
    this.counterText,
    this.textAlign = TextAlign.start,
    this.borderRadius,
    this.contentPadding,
    this.style,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    // Label (VD "Password", "Full name"...) — trước đây hardcode
    // `AppColors.textPrimary` (gần như ĐEN), gần như biến mất trên nền tối.
    final labelColor = isDark ? AppColors.darkBtnGhostText : AppColors.textPrimary;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (label != null) ...[
          Text(label!, style: AppTextStyles.label.copyWith(color: labelColor)),
          const SizedBox(height: AppSizes.paddingXs),
        ],
        TextFormField(
          controller: controller,
          onChanged: onChanged,
          obscureText: obscureText,
          keyboardType: keyboardType,
          validator: validator,
          maxLines: maxLines,
          enabled: enabled,
          inputFormatters: inputFormatters,
          textInputAction: textInputAction,
          onEditingComplete: onEditingComplete,
          onFieldSubmitted: onSubmitted,
          maxLength: maxLength,
          textAlign: textAlign,
          style: style,
          decoration: InputDecoration(
            isDense: true,
            contentPadding: contentPadding ?? const EdgeInsets.symmetric(
              horizontal: 12,
              vertical: 10,
            ),
            hintText: hint,
            errorText: errorText,
            prefixIcon: prefixIcon,
            suffixIcon: suffixIcon,
            counterText: counterText,
            border: borderRadius != null
                ? OutlineInputBorder(borderRadius: BorderRadius.circular(borderRadius!))
                : null,
          ),
        ),
      ],
    );
  }
}
