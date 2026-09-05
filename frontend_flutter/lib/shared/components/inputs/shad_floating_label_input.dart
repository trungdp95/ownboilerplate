import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';

class ShadFloatingLabelInput extends StatefulWidget {
  final String label;
  final String? placeholder;
  final TextEditingController? controller;
  final ValueChanged<String>? onChanged;

  const ShadFloatingLabelInput({
    super.key,
    required this.label,
    this.placeholder,
    this.controller,
    this.onChanged,
  });

  @override
  State<ShadFloatingLabelInput> createState() => _ShadFloatingLabelInputState();
}

class _ShadFloatingLabelInputState extends State<ShadFloatingLabelInput> {
  final _focusNode = FocusNode();
  bool _hasText = false;

  @override
  void initState() {
    super.initState();
    _focusNode.addListener(_onFocusChanged);
    if (widget.controller != null) {
      widget.controller!.addListener(_onTextChanged);
      _hasText = widget.controller!.text.isNotEmpty;
    }
  }

  @override
  void dispose() {
    _focusNode.dispose();
    super.dispose();
  }

  void _onFocusChanged() => setState(() {});

  void _onTextChanged() {
    final hasText = widget.controller?.text.isNotEmpty ?? false;
    if (hasText != _hasText) {
      setState(() => _hasText = hasText);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isActive = _focusNode.hasFocus || _hasText;

    return Stack(
      clipBehavior: Clip.none,
      children: [
        ShadInput(
          focusNode: _focusNode,
          controller: widget.controller,
          placeholder: isActive && widget.placeholder != null
              ? Text(widget.placeholder!)
              : null,
          onChanged: widget.onChanged,
        ),
        AnimatedPositioned(
          left: 16,
          top: isActive ? -24.0 : 14.0,
          duration: const Duration(milliseconds: 150),
          curve: Curves.easeOut,
          child: AnimatedDefaultTextStyle(
            duration: const Duration(milliseconds: 150),
            style: AppTextStyles.label.copyWith(
              color: isActive ? AppColors.primary : AppColors.textHint,
            ),
            child: Text(widget.label),
          ),
        ),
      ],
    );
  }
}
