import 'package:flutter/widgets.dart';

/// 1 cột của [AppDataTable] — chỉ định nghĩa cách hiển thị, không tự biết
/// gì về nguồn dữ liệu (Controller/Repository truyền `rows` đã sẵn sàng).
class AppDataColumn<T> {
  final String label;

  /// Trọng số chiều rộng cột (dùng trong `Expanded(flex: weight)`) — cột
  /// nào nội dung dài hơn thì đặt `weight` lớn hơn. Mặc định các cột chia
  /// đều.
  final int weight;
  final Widget Function(T row) cellBuilder;
  final Alignment alignment;

  const AppDataColumn({
    required this.label,
    required this.cellBuilder,
    this.weight = 1,
    this.alignment = Alignment.centerLeft,
  });
}
