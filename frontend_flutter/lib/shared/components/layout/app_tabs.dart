import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

class AppTabs extends StatelessWidget {
  final String value;
  final ValueChanged<String> onChanged;

  /// Mỗi tab: (giá trị dùng để so khớp tab đang chọn, label hiển thị, nội
  /// dung tab). Value và label tách riêng vì label có thể là text hiển thị
  /// khác với key thực (VD: value 'all' nhưng label 'Tất cả').
  final List<(String value, String label, Widget content)> tabs;
  final double width;

  /// Cho content của tab đang chọn giãn hết chiều cao khả dụng (bọc trong
  /// `Expanded`) — bật khi content là danh sách cuộn (ListView) và AppTabs
  /// nằm trong một vùng đã có chiều cao xác định (VD: `Expanded` của
  /// `Column`). Để `false` (mặc định) khi content có kích thước tự nhiên
  /// hoặc AppTabs nằm trong vùng cuộn không giới hạn chiều cao.
  final bool expandContent;

  /// Có build/layout content của các tab KHÔNG active hay không. Để `true`
  /// (mặc định) giữ nguyên state khi đổi qua lại giữa các tab. Khi content
  /// là danh sách cuộn (ListView) và [expandContent] bật, PHẢI đặt `false`
  /// — vì chỉ tab đang chọn được bọc `Expanded`, các tab còn lại vẫn bị
  /// layout với chiều cao vô hạn nếu maintainState bật, khiến ListView
  /// crash ("Vertical viewport was given unbounded height").
  final bool maintainState;

  const AppTabs({
    super.key,
    required this.value,
    required this.onChanged,
    required this.tabs,
    this.width = 300,
    this.expandContent = false,
    this.maintainState = true,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      child: ShadTabs<String>(
        value: value,
        maintainState: maintainState,
        tabs: tabs.map((t) {
          return ShadTab(
            value: t.$1,
            expandContent: expandContent,
            content: Padding(
              padding: const EdgeInsets.all(12),
              child: t.$3,
            ),
            child: Text(t.$2),
          );
        }).toList(),
        onChanged: onChanged,
      ),
    );
  }
}
