import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

/// Dropdown lọc dữ liệu dùng chung (VD: lọc theo danh mục, trạng thái) —
/// `null` trong [options] đại diện "Tất cả" nếu [allowClear] bật. Dùng làm
/// 1 trong các filter ghép vào [AppTableToolbar].
class AppDropdownFilter<T> extends StatelessWidget {
  final String placeholder;
  final T? value;
  final List<(T value, String label)> options;
  final ValueChanged<T?> onChanged;
  final double minWidth;

  const AppDropdownFilter({
    super.key,
    required this.placeholder,
    required this.value,
    required this.options,
    required this.onChanged,
    this.minWidth = 160,
  });

  @override
  Widget build(BuildContext context) {
    return ShadSelect<T>(
      placeholder: Text(placeholder),
      initialValue: value,
      minWidth: minWidth,
      allowDeselection: true,
      options: [
        for (final option in options)
          ShadOption(value: option.$1, child: Text(option.$2)),
      ],
      selectedOptionBuilder: (context, selected) =>
          Text(options.firstWhere((o) => o.$1 == selected).$2),
      onChanged: onChanged,
    );
  }
}
