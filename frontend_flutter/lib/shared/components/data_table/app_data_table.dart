import 'package:flutter/material.dart';

import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/constants/app_sizes.dart';
import '../indicators/empty_state.dart';
import '../indicators/loading_indicator.dart';
import 'app_data_column.dart';
import 'app_pagination_bar.dart';

/// Bảng dữ liệu dùng chung — CHỈ lo hiển thị cột/dòng + phân trang, không
/// biết gì về search/filter/tab (những thứ đó ghép rời qua
/// [AppTableToolbar] ở phía trên bảng, xem ghi chú trong file đó). Cách
/// tách này tránh phải viết N bảng gần giống nhau cho N màn hình có bộ lọc
/// khác nhau — 1 bảng, filter ghép tuỳ màn hình.
///
/// [rows] đã là dữ liệu CỦA ĐÚNG TRANG hiện tại (Controller tự cắt theo
/// `page`/`pageSize`, hoặc backend đã phân trang sẵn) — bảng không tự cắt.
class AppDataTable<T> extends StatelessWidget {
  final List<AppDataColumn<T>> columns;
  final List<T> rows;
  final bool isLoading;

  final int page;
  final int pageSize;
  final int totalItems;
  final List<int> pageSizeOptions;
  final ValueChanged<int> onPageChanged;
  final ValueChanged<int> onPageSizeChanged;

  final String emptyTitle;
  final String? emptyMessage;

  /// Bấm vào 1 dòng — `null` thì dòng không phản ứng khi hover/bấm.
  final void Function(T row)? onRowTap;

  const AppDataTable({
    super.key,
    required this.columns,
    required this.rows,
    required this.page,
    required this.pageSize,
    required this.totalItems,
    required this.onPageChanged,
    required this.onPageSizeChanged,
    this.pageSizeOptions = const [10, 20, 50],
    this.isLoading = false,
    this.emptyTitle = 'Không có dữ liệu',
    this.emptyMessage,
    this.onRowTap,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(child: _buildBody(context)),
        const SizedBox(height: AppSizes.paddingSm),
        AppPaginationBar(
          page: page,
          pageSize: pageSize,
          totalItems: totalItems,
          pageSizeOptions: pageSizeOptions,
          onPageChanged: onPageChanged,
          onPageSizeChanged: onPageSizeChanged,
        ),
      ],
    );
  }

  Widget _buildBody(BuildContext context) {
    if (isLoading) {
      return const Center(child: LoadingIndicator(size: 32));
    }
    if (rows.isEmpty) {
      return EmptyState(icon: Icons.table_rows_outlined, title: emptyTitle, message: emptyMessage);
    }
    final isDark = ThemeProvider.of(context).isDark;
    final borderColor = isDark ? AppColors.darkActionCardBorder : AppColors.border;
    final dividerColor = isDark ? AppColors.darkActionCardBorder : AppColors.divider;

    return Container(
      decoration: BoxDecoration(
        border: Border.all(color: borderColor),
        borderRadius: BorderRadius.circular(AppSizes.radiusMd),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _buildHeaderRow(isDark),
          Expanded(
            child: ListView.separated(
              itemCount: rows.length,
              separatorBuilder: (_, _) => Divider(height: 1, color: dividerColor),
              itemBuilder: (context, index) => _buildDataRow(context, rows[index], isDark),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeaderRow(bool isDark) {
    final bg = isDark ? AppColors.darkBtnSecondaryBg : AppColors.background;
    final textColor = isDark ? AppColors.darkBtnGhostText : AppColors.textSecondary;
    final borderColor = isDark ? AppColors.darkBtnSecondaryHover : AppColors.divider;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppSizes.paddingMd, vertical: AppSizes.paddingSm),
      decoration: BoxDecoration(color: bg, border: Border(bottom: BorderSide(color: borderColor))),
      child: Row(
        children: [
          for (int i = 0; i < columns.length; i++) ...[
            if (i > 0) const SizedBox(width: AppSizes.paddingMd),
            Expanded(
              flex: columns[i].weight,
              // Header PHẢI căn theo đúng `column.alignment` giống data cell
              // — nếu không, cột số (data căn phải) sẽ có label header nằm
              // lệch hẳn sang trái so với số liệu bên dưới nó. Khoảng dính
              // giữa 2 header cột số đứng cạnh nhau chỉ cần đủ gap (đã tăng
              // lên AppSizes.paddingMd ở dưới) là hết, không cần ép căn trái.
              child: Align(
                alignment: columns[i].alignment,
                child: Text(
                  columns[i].label,
                  style: AppTextStyles.label.copyWith(color: textColor),
                  overflow: TextOverflow.ellipsis,
                  maxLines: 1,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildDataRow(BuildContext context, T row, bool isDark) {
    final rowBg = isDark ? AppColors.darkActionCardBg : Colors.transparent;
    final hoverColor = isDark ? AppColors.darkBtnSecondaryBg : null;

    return Material(
      color: rowBg,
      child: InkWell(
        onTap: onRowTap == null ? null : () => onRowTap!(row),
        hoverColor: hoverColor,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: AppSizes.paddingMd, vertical: AppSizes.paddingSm),
          child: Row(
            children: [
              for (int i = 0; i < columns.length; i++) ...[
                if (i > 0) const SizedBox(width: AppSizes.paddingMd),
                Expanded(
                  flex: columns[i].weight,
                  child: Align(alignment: columns[i].alignment, child: columns[i].cellBuilder(row)),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
