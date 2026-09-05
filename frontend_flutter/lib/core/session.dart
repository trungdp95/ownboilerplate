// lib/core/session.dart
import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

class Session {
  static const _key = 'session_data';

  static Future<void> save({
    required String accessToken,
    required String refreshToken,
    required Map<String, dynamic> user,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    // Lưu toàn bộ user data + tokens
    final data = <String, dynamic>{
      'access_token':  accessToken,
      'refresh_token': refreshToken,
      'saved_at':      DateTime.now().toIso8601String(),
      ...user, // giữ nguyên tất cả fields từ server
    };
    await prefs.setString(_key, jsonEncode(data));
  }

  /// Cập nhật profile user mà không thay đổi tokens
  static Future<void> updateUser(Map<String, dynamic> user) async {
    final prefs    = await SharedPreferences.getInstance();
    final existing = await load() ?? {};
    final merged   = {...existing, ...user};
    await prefs.setString(_key, jsonEncode(merged));
  }

  static Future<Map<String, dynamic>?> load() async {
    final prefs = await SharedPreferences.getInstance();
    final raw   = prefs.getString(_key);
    if (raw == null) return null;
    try {
      final data = jsonDecode(raw) as Map<String, dynamic>;
      if (data['access_token'] != null) return data;
      return null;
    } catch (_) {
      return null;
    }
  }

  static Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear(); // xóa toàn bộ cache, không chỉ session token
  }

  static Future<String?> getToken() async =>
      (await load())?['access_token'] as String?;

  static Future<String?> getRefreshToken() async =>
      (await load())?['refresh_token'] as String?;

  /// Cập nhật chỉ access_token sau khi refresh
  static Future<void> updateAccessToken(String newToken) async {
    final data = await load();
    if (data == null) return;
    data['access_token'] = newToken;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_key, jsonEncode(data));
  }

  static Future<Map<String, dynamic>> getUser() async =>
      (await load()) ?? {};

  static Future<String> getName() async =>
      (await getUser())['full_name'] as String? ?? '';

  static Future<String> getRole() async =>
      (await getUser())['role'] as String? ?? 'STAFF';

  /// shop hiện tại — dùng để scope mọi query/ghi vào local DB (tránh lẫn
  /// cache giữa các shop dùng chung máy, xem core/db/tables.dart::LocalProducts).
  ///
  /// Đọc từ claim `shop_id` trong access_token (JWT) — đây là giá trị THẬT
  /// mà backend dùng để scope mọi query mỗi request (xem
  /// backend/app/features/auth/schemas.py::TokenPayload), khác với field
  /// `default_shop_id` trả về trong object `user` lúc login (chỉ là gợi ý
  /// shop mặc định, tên field cũng khác — dùng nhầm field này trước đây
  /// khiến getShopId() luôn trả về rỗng, không lọc được gì).
  static Future<String> getShopId() async {
    final token = await getToken();
    if (token != null && token.isNotEmpty) {
      final claim = _decodeJwtClaim(token, 'shop_id');
      if (claim != null && claim.isNotEmpty) return claim;
    }
    final user = await getUser();
    return (user['shop_id'] ?? user['default_shop_id'])?.toString() ?? '';
  }

  static String? _decodeJwtClaim(String token, String key) {
    try {
      final parts = token.split('.');
      if (parts.length != 3) return null;
      var payload = parts[1];
      payload += '=' * ((4 - payload.length % 4) % 4); // base64url padding
      final json = jsonDecode(utf8.decode(base64Url.decode(payload))) as Map<String, dynamic>;
      return json[key]?.toString();
    } catch (_) {
      return null;
    }
  }

  static Future<bool> isLoggedIn() async {
    final token = await getToken();
    return token != null && token.isNotEmpty;
  }
}