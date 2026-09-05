import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

class AppBadge extends StatelessWidget {
  final String text;
  final bool destructive;
  final bool outline;

  /// Override màu cho badge trạng thái ĐẶC THÙ không khớp 3 biến thể chuẩn
  /// (VD "Hoàn thành" xanh emerald nhạt, "Chờ xử lý" vàng amber) — vẫn đi
  /// qua `ShadBadge` (không tự vẽ `Container`/hardcode), chỉ truyền thẳng
  /// màu xuống theme của shadcn_ui.
  final Color? backgroundColor;
  final Color? foregroundColor;
  final Color? borderColor;

  const AppBadge({
    super.key,
    required this.text,
    this.destructive = false,
    this.outline = false,
    this.backgroundColor,
    this.foregroundColor,
    this.borderColor,
  });

  factory AppBadge.secondary(String text) => AppBadge(text: text);

  factory AppBadge.outline(String text) => AppBadge(text: text, outline: true);

  factory AppBadge.destructive(String text) =>
      AppBadge(text: text, destructive: true);

  @override
  Widget build(BuildContext context) {
    final shape = borderColor == null
        ? null
        : StadiumBorder(side: BorderSide(color: borderColor!));
    if (destructive) {
      return ShadBadge.destructive(
        backgroundColor: backgroundColor,
        foregroundColor: foregroundColor,
        shape: shape,
        child: Text(text),
      );
    }
    if (outline) {
      return ShadBadge.outline(
        backgroundColor: backgroundColor,
        foregroundColor: foregroundColor,
        shape: shape,
        child: Text(text),
      );
    }
    return ShadBadge.secondary(
      backgroundColor: backgroundColor,
      foregroundColor: foregroundColor,
      shape: shape,
      child: Text(text),
    );
  }
}
