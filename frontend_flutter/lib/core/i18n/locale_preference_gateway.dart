abstract interface class LocalePreferenceGateway {
  /// Returns the user's saved language (`vi` or `en`), or null for system.
  Future<String?> fetch();

  /// Persists a language; null means follow the device language.
  Future<void> save(String? languageCode);
}
