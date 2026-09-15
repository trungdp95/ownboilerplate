import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'locale_preference_gateway.dart';

/// Owns a system/vi/en selection. Device persistence is authoritative while
/// offline; the API is reconciled opportunistically after startup and writes.
class LocaleController extends ChangeNotifier {
  LocaleController(this._gateway);

  static const _preferenceKey = 'app_locale';
  static const supportedLocales = [Locale('vi'), Locale('en')];

  final LocalePreferenceGateway _gateway;
  Locale? _locale;
  SharedPreferences? _preferences;

  Locale? get locale => _locale;

  Future<void> load() async {
    _preferences = await SharedPreferences.getInstance();
    final savedCode = _preferences!.getString(_preferenceKey);
    _locale = _decode(savedCode);

    // `system` is an explicit device-only choice. The backend can store only
    // vi/en, so it must not overwrite that choice with an older remote value.
    if (savedCode == 'system') return;

    try {
      final remote = _decode(await _gateway.fetch());
      if (remote != _locale) {
        _locale = remote;
        await _persist();
      }
    } catch (_) {
      // Keep the device choice if the user is offline or the API is unavailable.
    }
  }

  Future<void> setLanguageCode(String code) =>
      setLocale(code == 'system' ? null : _decode(code));

  Future<void> setLocale(Locale? value) async {
    if (_locale == value) return;
    _locale = value;
    notifyListeners();
    await _persist();
    try {
      await _gateway.save(value?.languageCode);
    } catch (_) {
      // Preserve the optimistic local choice and retry via a future app start.
    }
  }

  Future<void> _persist() async {
    await _preferences?.setString(
      _preferenceKey,
      _locale?.languageCode ?? 'system',
    );
  }

  Locale? _decode(String? code) => switch (code) {
    'vi' => const Locale('vi'),
    'en' => const Locale('en'),
    _ => null,
  };
}
