import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/constants/app_sizes.dart';

/// Thanh phân trang dùng chung — chọn số dòng/trang (10/20/50 mặc định) +
/// điều hướng trang trước/sau. Tách riêng khỏi [AppDataTable] để dùng được
/// độc lập cho danh sách dạng khác (card grid, list...), không chỉ bảng.
///
/// Component THUẦN HIỂN THỊ — không tự cắt dữ liệu theo trang; nơi gọi
/// (Controller) chịu trách nhiệm cắt `rows` theo `page`/`pageSize` (hoặc
/// truyền `page`/`pageSize` cho backend nếu phân trang server-side).
class AppPaginationBar extends StatelessWidget {
  final int page;
  final int pageSize;
  final int totalItems;
  final List<int> pageSizeOptions;
  final ValueChanged<int> onPageChanged;
  final ValueChanged<int> onPageSizeChanged;

  const AppPaginationBar({
    super.key,
    required this.page,
    required this.pageSize,
    required this.totalItems,
    required this.onPageChanged,
    required this.onPageSizeChanged,
    this.pageSizeOptions = const [10, 20, 50],
  });

  int get _totalPages => totalItems == 0 ? 1 : (totalItems / pageSize).ceil();

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    // DARK THEME: text phụ + icon mũi tên dùng mã màu riêng (yêu cầu cụ
    // thể) — trước đây icon hardcode `AppColors.textSecondary` (xám sáng,
    // hợp nền sáng) cho CẢ trạng thái bật lẫn tắt, không phân biệt được nút
    // đang disabled hay không trên nền tối.
    final mutedText = isDark ? AppColors.darkBtnGhostText : null;
    final iconColor = isDark ? AppColors.darkBtnGhostText : AppColors.textSecondary;
    final iconDisabledColor = isDark ? AppColors.darkBtnDisabledText : AppColors.textSecondary;

    final start = totalItems == 0 ? 0 : (page - 1) * pageSize + 1;
    final end = (page * pageSize).clamp(0, totalItems);
    return Wrap(
      alignment: WrapAlignment.spaceBetween,
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: AppSizes.paddingMd,
      runSpacing: AppSizes.paddingSm,
      children: [
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text('Hiển thị', style: AppTextStyles.bodySmall.copyWith(color: mutedText)),
            const SizedBox(width: 8),
            ShadSelect<int>(
              initialValue: pageSize,
              minWidth: 64,
              options: [
                for (final size in pageSizeOptions)
                  ShadOption(value: size, child: Text('$size')),
              ],
              selectedOptionBuilder: (context, value) => Text('$value'),
              onChanged: (value) {
                if (value != null) onPageSizeChanged(value);
              },
            ),
            const SizedBox(width: 8),
            Text('dòng / trang', style: AppTextStyles.bodySmall.copyWith(color: mutedText)),
          ],
        ),
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              totalItems == 0 ? '0 kết quả' : '$start–$end / $totalItems',
              style: AppTextStyles.bodySmall.copyWith(color: mutedText),
            ),
            const SizedBox(width: AppSizes.paddingSm),
            IconButton(
              icon: const Icon(Icons.chevron_left, size: 20),
              color: page > 1 ? iconColor : iconDisabledColor,
              onPressed: page > 1 ? () => onPageChanged(page - 1) : null,
              visualDensity: VisualDensity.compact,
            ),
            Text('$page / $_totalPages', style: AppTextStyles.bodySmall.copyWith(color: mutedText)),
            IconButton(
              icon: const Icon(Icons.chevron_right, size: 20),
              color: page < _totalPages ? iconColor : iconDisabledColor,
              onPressed:
                  page < _totalPages ? () => onPageChanged(page + 1) : null,
              visualDensity: VisualDensity.compact,
            ),
          ],
        ),
      ],
    );
  }
}
