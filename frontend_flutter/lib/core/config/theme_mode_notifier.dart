import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class ThemeModeNotifier extends ChangeNotifier {
  static const _themeKey = 'app_theme_mode_is_dark';

  ThemeMode _mode = ThemeMode.light;

  ThemeMode get mode => _mode;
  bool get isDark => _mode == ThemeMode.dark;

  /// Đọc theme đã lưu từ lần trước — gọi trước `runApp()` để tránh app luôn
  /// khởi động ở light theme rồi "nhấp nháy" đổi sang dark ngay sau đó.
  Future<void> load() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final savedDark = prefs.getBool(_themeKey);
      if (savedDark != null) {
        _mode = savedDark ? ThemeMode.dark : ThemeMode.light;
      }
    } catch (_) {
      // Không có SharedPreferences (VD: lần chạy test) — giữ mặc định light.
    }
  }

  void toggle() {
    _mode = _mode == ThemeMode.light ? ThemeMode.dark : ThemeMode.light;
    notifyListeners();
    _save();
  }

  Future<void> _save() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_themeKey, isDark);
    } catch (_) {}
  }
}
