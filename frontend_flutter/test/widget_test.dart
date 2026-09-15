import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:truecart_flutter_boilerplate/app/app.dart';
import 'package:truecart_flutter_boilerplate/core/config/theme_mode_notifier.dart';
import 'package:truecart_flutter_boilerplate/core/i18n/locale_controller.dart';
import 'package:truecart_flutter_boilerplate/core/i18n/locale_preference_gateway.dart';

void main() {
  testWidgets('renders the localized starter screen', (tester) async {
    SharedPreferences.setMockInitialValues({});
    final theme = ThemeModeNotifier();
    final locale = LocaleController(_NoopLocaleGateway());
    await locale.load();

    await tester.pumpWidget(
      BoilerplateApp(themeModeNotifier: theme, localeController: locale),
    );
    await tester.pumpAndSettle();

    expect(find.text('Flutter Boilerplate'), findsOneWidget);
    expect(find.textContaining('Add your features'), findsOneWidget);
  });
}

class _NoopLocaleGateway implements LocalePreferenceGateway {
  @override
  Future<String?> fetch() async => null;

  @override
  Future<void> save(String? languageCode) async {}
}
