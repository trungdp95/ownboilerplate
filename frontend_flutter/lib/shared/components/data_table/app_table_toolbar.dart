import 'package:flutter/material.dart';

import '../../../core/constants/app_sizes.dart';

/// Thanh filter phía trên [AppDataTable] — GHÉP RỜI các mảnh filter màn
/// hình đó thực sự cần (search/dropdown/tab/ngày), không phải 1 component
/// cứng nhắc bắt buộc đủ 4 loại filter. Mỗi slot đều optional:
///
/// ```dart
/// AppTableToolbar(
///   search: AppSearchField(hint: 'Tìm đơn hàng...', onChanged: controller.setSearch),
///   filterTabs: AppFilterTabs(value: controller.statusFilter, tabs: [...], onChanged: ...),
///   dropdowns: [AppDropdownFilter(...)],
///   dateRange: AppDateRangeFilter(...),
/// )
/// ```
///
/// Vì sao tách rời thay vì 1 bảng ôm hết mọi filter: mỗi danh sách
/// (đơn hàng, sản phẩm, khách hàng...) cần tổ hợp filter khác nhau — nhồi
/// hết vào 1 component buộc màn hình nào cũng phải "che" bớt filter không
/// dùng tới (props thừa, code khó đọc); tách riêng từng mảnh + 1 bảng dùng
/// chung thì mỗi màn hình tự ghép đúng thứ mình cần, không lặp lại
/// `AppDataTable`.
class AppTableToolbar extends StatelessWidget {
  final Widget? search;
  final Widget? filterTabs;
  final List<Widget> dropdowns;
  final Widget? dateRange;

  /// Filter đặc thù màn hình, không thuộc 4 loại chuẩn ở trên — vẫn nên ưu
  /// tiên tái sử dụng component có sẵn trước khi tự viết mới (xem
  /// `OFFLINE_FIRST_RULES.md` mục 2).
  final List<Widget> extra;

  const AppTableToolbar({
    super.key,
    this.search,
    this.filterTabs,
    this.dropdowns = const [],
    this.dateRange,
    this.extra = const [],
  });

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: AppSizes.paddingSm,
      runSpacing: AppSizes.paddingSm,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        if (search != null) SizedBox(width: 260, child: search),
        if (filterTabs != null) filterTabs!,
        ...dropdowns,
        if (dateRange != null) dateRange!,
        ...extra,
      ],
    );
  }
}
