import 'package:flutter/material.dart';

class AppColors {
  AppColors._();

  static const Color primary = Color(0xFF2B7A4B);
  static const Color primaryLight = Color(0xFF4CAF50);
  static const Color primaryDark = Color(0xFF1B5E20);

  static const Color accent = Color(0xFFFF9800);
  static const Color accentLight = Color(0xFFFFB74D);

  static const Color background = Color(0xFFF5F5F5);
  static const Color surface = Colors.white;
  static const Color error = Color(0xFFD32F2F);

  static const Color textPrimary = Color(0xFF212121);
  static const Color textSecondary = Color(0xFF757575);
  static const Color textHint = Color(0xFFBDBDBD);

  static const Color border = Color(0xFFE0E0E0);
  static const Color divider = Color(0xFFEEEEEE);

  // Dark theme (deep blue)
  static const Color darkBackground = Color(0xFF1A1D2E);
  static const Color darkSurface = Color(0xFF252839);
  static const Color darkTextPrimary = Color(0xFFF0F0F0);
  static const Color darkTextSecondary = Color(0xFFB0B4C8);
  static const Color darkTextHint = Color(0xFF7B7F92);
  static const Color darkBorder = Color(0xFF4A4D64);
  static const Color darkDivider = Color(0xFF383B50);

  // Dark theme — riêng cho Button/ActionButtonCard (theo yêu cầu mã màu hệ
  // thống cụ thể, KHÔNG dùng chung với `darkSurface`/`darkBorder` ở trên —
  // 2 bộ palette phục vụ mục đích khác nhau, tránh đổi 1 chỗ ảnh hưởng chỗ
  // kia ngoài ý muốn).
  static const Color darkBtnPrimaryBg = Color(0xFF10B981);
  static const Color darkBtnPrimaryHover = Color(0xFF059669);
  // Dùng chung cho nền Secondary Button, nền hover Outline/Ghost Button.
  static const Color darkBtnSecondaryBg = Color(0xFF1E293B);
  // Dùng chung cho hover-bg Secondary Button VÀ border Secondary/Outline
  // Button (đúng theo mã màu được giao: cả 2 đều là #334155).
  static const Color darkBtnSecondaryHover = Color(0xFF334155);
  // Text mặc định trên Primary/Secondary/Outline Button khi ở dark theme.
  static const Color darkBtnText = Color(0xFFF8FAFC);
  static const Color darkBtnGhostText = Color(0xFF9CA3AF);
  static const Color darkBtnDestructiveBg = Color(0xFF7F1D1D);
  static const Color darkBtnDestructiveHover = Color(0xFF991B1B);
  static const Color darkBtnDisabledBg = Color(0xFF1E293B);
  static const Color darkBtnDisabledText = Color(0xFF475569);
  static const Color darkActionCardBg = Color(0xFF111827);
  static const Color darkActionCardHoverBg = Color(0xFF1F2937);
  static const Color darkActionCardBorder = Color(0xFF1F2937);
  static const Color darkBtnDisabledBorder = Color(0xFF334155);
  // Nền "muted emerald" — dùng cho trạng thái Loading của `AppButton` VÀ
  // trạng thái "đã chọn" của `PaymentMethodSelector` (cùng 1 giá trị theo
  // đúng bảng màu được giao, đặt tên chung để không lặp lại 1 hex ở 2 nơi).
  static const Color darkEmeraldMuted = Color(0xFF065F46);
  // Text/spinner sáng hơn `darkBtnPrimaryBg` — riêng cho trạng thái Loading
  // (đủ tương phản trên nền `darkEmeraldMuted` tối hơn nền Default).
  static const Color darkEmeraldText = Color(0xFF34D399);

  // Dark theme — riêng cho nhóm Input/Form Control (AppTextField,
  // AppSearchField, AppMoneyField, CustomerPicker, ShadInput...). Nền/viền
  // default/focus TÁI DÙNG đúng các hằng số Button ở trên (cùng giá trị hex
  // theo mã màu được giao — #1E293B/#334155/#10B981/#475569/#9CA3AF), chỉ
  // thêm mới phần input KHÔNG trùng: placeholder, nền disabled riêng, và
  // error state.
  static const Color darkInputPlaceholder = Color(0xFF64748B);
  static const Color darkInputDisabledBg = Color(0xFF0F172A);
  static const Color darkInputErrorBorder = Color(0xFFEF4444);
  static const Color darkInputErrorText = Color(0xFFFCA5A5);

  // Dark theme — riêng cho trạng thái bàn ăn (TableCard). "Có sẵn" tái dùng
  // `darkBtnPrimaryBg`/`darkActionCardBorder`, "Đang dọn" tái dùng
  // `darkInputPlaceholder`/`darkBtnSecondaryHover` (đúng giá trị hex được
  // giao, tránh định nghĩa trùng).
  static const Color darkTableOccupied = Color(0xFFF59E0B);
  static const Color darkTableReserved = Color(0xFF3B82F6);
  static const Color darkTableReservedBorder = Color(0xFF1D4ED8);

  // Old auth compatibility
  static const Color blue = Color(0xFF2563EB);
  static const Color blueHi = Color(0xFF3B82F6);
  static const Color bg2 = Color(0xFFF8FAFC);
  static const Color bg3 = Color(0xFFF1F5F9);
  static const Color bgBlue = Color(0xFFEFF6FF);
  static const Color danger = Color(0xFFDC2626);
  static const Color success = Color(0xFF16A34A);
  static const Color text0 = Color(0xFF0F172A);
  static const Color text3 = Color(0xFF94A3B8);
  static const Color border0 = Color(0xFFE2E8F0);
  static const Color border1 = Color(0xFFCBD5E1);
}
