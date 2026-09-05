import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data_table/app_dropdown_filter.dart';

/// Dialog nhỏ "chọn 1 giá trị từ danh sách rồi xác nhận" — dùng chung cho
/// mọi luồng kiểu "+ Thêm..." cần người dùng chọn 1 option trước khi tạo
/// (VD: chọn danh mục để thêm tab mới ở dialog Nhập kho). Trả về giá trị đã
/// chọn, hoặc `null` nếu người dùng huỷ.
///
/// Bọc [AppDropdownFilter] trong `SizedBox` chiều rộng cố định — bắt buộc vì
/// `AlertDialog` tự đo intrinsic width cho content, còn `ShadSelect` (bên
/// trong `AppDropdownFilter`) dùng `LayoutBuilder` nên KHÔNG hỗ trợ intrinsic
/// sizing, thiếu bước này sẽ crash "computeMaxIntrinsicWidth... not
/// implemented".
class SelectOptionDialog {
  static Future<T?> show<T>(
    BuildContext context, {
    required String title,
    required String placeholder,
    required List<(T value, String label)> options,
    required T initialValue,
    String confirmLabel = 'Thêm',
    String cancelLabel = 'Huỷ',
    double width = 280,
  }) {
    var selected = initialValue;
    return showDialog<T>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, setDialogState) {
          return AlertDialog(
            title: Text(title),
            content: SizedBox(
              width: width,
              child: AppDropdownFilter<T>(
                placeholder: placeholder,
                value: selected,
                minWidth: width,
                options: options,
                onChanged: (value) => setDialogState(() => selected = value ?? selected),
              ),
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(dialogContext), child: Text(cancelLabel)),
              ShadButton(onPressed: () => Navigator.pop(dialogContext, selected), child: Text(confirmLabel)),
            ],
          );
        },
      ),
    );
  }
}
