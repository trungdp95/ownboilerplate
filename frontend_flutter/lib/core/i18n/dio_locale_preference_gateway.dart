import 'dart:async';

import 'package:dio/dio.dart';

import 'locale_preference_gateway.dart';

/// Syncs the local language choice with the boilerplate's authenticated
/// `/api/i18n/user-language` API. An unset API base URL deliberately makes
/// this a no-op, so the starter app remains runnable without a backend.
class DioLocalePreferenceGateway implements LocalePreferenceGateway {
  DioLocalePreferenceGateway(this._dio, {this.accessTokenProvider});

  final Dio _dio;

  /// Inject the same token source used by the app's authenticated API client.
  /// It is optional so the starter remains usable before auth is wired.
  final FutureOr<String?> Function()? accessTokenProvider;

  bool get _isConfigured => _dio.options.baseUrl.trim().isNotEmpty;

  Future<Options> _options() async {
    final token = await accessTokenProvider?.call();
    return Options(
      headers: token == null || token.isEmpty
          ? null
          : {'Authorization': 'Bearer $token'},
    );
  }

  @override
  Future<String?> fetch() async {
    if (!_isConfigured) return null;
    try {
      final response = await _dio.get<Map<String, dynamic>>(
        '/api/i18n/user-language',
        options: await _options(),
      );
      final language = response.data?['language'];
      return language is String && (language == 'vi' || language == 'en')
          ? language
          : null;
    } on DioException catch (error) {
      // A guest user or an offline API has no remote preference to reconcile.
      if (error.response?.statusCode == 401 ||
          error.response?.statusCode == 404) {
        return null;
      }
      rethrow;
    }
  }

  @override
  Future<void> save(String? languageCode) async {
    // The current backend stores only supported languages, not a `system`
    // sentinel. System mode deliberately stays device-local.
    if (!_isConfigured || languageCode == null) return;
    await _dio.patch<void>(
      '/api/i18n/user-language',
      data: {'language': languageCode},
      options: await _options(),
    );
  }
}
