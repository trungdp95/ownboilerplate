import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../../../core/theme/app_text_styles.dart';

/// Bộ lọc khoảng ngày (từ - đến) dùng chung — 2 `ShadDatePicker` độc lập
/// thay vì widget "range" gộp 1 popover, để chắc chắn hoạt động ổn định và
/// dễ đọc code hơn là phụ thuộc API range phức tạp của shadcn_ui. Dùng làm
/// 1 trong các filter ghép vào [AppTableToolbar].
class AppDateRangeFilter extends StatelessWidget {
  final DateTime? from;
  final DateTime? to;
  final ValueChanged<DateTime?> onFromChanged;
  final ValueChanged<DateTime?> onToChanged;

  const AppDateRangeFilter({
    super.key,
    required this.from,
    required this.to,
    required this.onFromChanged,
    required this.onToChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        ShadDatePicker(
          width: 160,
          placeholder: const Text('Từ ngày', style: AppTextStyles.bodySmall),
          selected: from,
          onChanged: onFromChanged,
        ),
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 6),
          child: Text('–', style: AppTextStyles.bodySmall),
        ),
        ShadDatePicker(
          width: 160,
          placeholder: const Text('Đến ngày', style: AppTextStyles.bodySmall),
          selected: to,
          onChanged: onToChanged,
        ),
      ],
    );
  }
}
