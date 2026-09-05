import 'package:flutter/services.dart';

/// Tự động chèn dấu chấm ngăn cách hàng nghìn khi gõ số tiền (VD: gõ
/// "50000" hiện ngay "50.000") — dùng cho mọi textbox nhập số tiền trong
/// app, xem [AppMoneyField].
class CurrencyInputFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    final digits = newValue.text.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.isEmpty) {
      return const TextEditingValue(text: '');
    }
    final formatted = format(digits);
    return TextEditingValue(
      text: formatted,
      selection: TextSelection.collapsed(offset: formatted.length),
    );
  }

  /// Chèn dấu chấm ngăn cách hàng nghìn vào 1 chuỗi số nguyên thuần
  /// (không dấu). Dùng cả khi hiển thị giá trị ban đầu lúc load màn Sửa.
  static String format(String digitsOnly) {
    final buffer = StringBuffer();
    for (int i = 0; i < digitsOnly.length; i++) {
      if (i > 0 && (digitsOnly.length - i) % 3 == 0) buffer.write('.');
      buffer.write(digitsOnly[i]);
    }
    return buffer.toString();
  }

  /// Ngược lại [format] — parse chuỗi đã có dấu chấm về `double` để gửi
  /// lên Service/Repository.
  static double parse(String formatted) =>
      double.tryParse(formatted.replaceAll('.', '')) ?? 0;
}

/// Format 1 số tiền VNĐ để HIỂN THỊ (dấu chấm ngăn cách hàng nghìn + hậu tố
/// "đ") — dùng chung cho mọi nơi trong app cần in ra số tiền dạng text (bảng,
/// thẻ thống kê, hoá đơn PDF...). KHÔNG tự viết lại hàm này ở từng file —
/// xem quy tắc "component/hàm dùng chung" trong `.ai-rules.md`.
String formatVnd(double amount) => '${CurrencyInputFormatter.format(amount.round().toString())}đ';
