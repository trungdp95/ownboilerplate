import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../../../core/utils/currency_input_formatter.dart';

/// Textbox nhập số tiền dùng chung — tự chèn dấu chấm ngăn cách hàng nghìn
/// khi gõ (qua [CurrencyInputFormatter]), trả về `double` đã parse qua
/// [onChanged]/[onSubmitted].
///
/// KHÔNG tự điền sẵn "0" khi [initialValue] là `null`/0 — chỉ hiện
/// [placeholder] cho tới khi người dùng gõ, tránh nhầm giữa "chưa nhập" và
/// "cố ý nhập 0". Truyền [initialValue] khi màn Sửa cần hiện giá trị THẬT
/// đã có sẵn (khác field mặc định lúc tạo mới).
class AppMoneyField extends StatefulWidget {
  final String placeholder;
  final double? initialValue;
  final bool enabled;
  final bool autofocus;
  final TextInputAction? textInputAction;
  final ValueChanged<double>? onChanged;
  final ValueChanged<double>? onSubmitted;

  const AppMoneyField({
    super.key,
    required this.placeholder,
    this.initialValue,
    this.enabled = true,
    this.autofocus = false,
    this.textInputAction,
    this.onChanged,
    this.onSubmitted,
  });

  @override
  State<AppMoneyField> createState() => _AppMoneyFieldState();
}

class _AppMoneyFieldState extends State<AppMoneyField> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    final initial = widget.initialValue;
    _controller = TextEditingController(
      text: (initial == null || initial == 0)
          ? ''
          : CurrencyInputFormatter.format(initial.round().toString()),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ShadInput(
      controller: _controller,
      enabled: widget.enabled,
      autofocus: widget.autofocus,
      placeholder: Text(widget.placeholder),
      keyboardType: TextInputType.number,
      textInputAction: widget.textInputAction,
      inputFormatters: [CurrencyInputFormatter()],
      onChanged: widget.onChanged == null
          ? null
          : (value) => widget.onChanged!(CurrencyInputFormatter.parse(value)),
      onSubmitted: widget.onSubmitted == null
          ? null
          : (value) => widget.onSubmitted!(CurrencyInputFormatter.parse(value)),
    );
  }
}
