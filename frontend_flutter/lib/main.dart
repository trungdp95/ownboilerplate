import 'dart:io' show Platform;

import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:bitsdojo_window/bitsdojo_window.dart';
import 'package:dio/dio.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';

import 'app/app.dart';
import 'core/config/theme_mode_notifier.dart';
import 'core/i18n/dio_locale_preference_gateway.dart';
import 'core/i18n/locale_controller.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await dotenv.load(fileName: '.env', isOptional: true);
  final themeModeNotifier = ThemeModeNotifier();
  await themeModeNotifier.load();
  final localeController = LocaleController(
    DioLocalePreferenceGateway(
      Dio(BaseOptions(baseUrl: dotenv.env['API_BASE_URL'] ?? '')),
    ),
  );
  await localeController.load();
  if (!kIsWeb && (Platform.isWindows || Platform.isLinux || Platform.isMacOS)) {
    doWhenWindowReady(() {
      final win = appWindow;
      win.minSize = const Size(1024, 680);
      win.size = const Size(1280, 800);
      win.alignment = Alignment.center;
      win.show();
    });
  }
  runApp(
    BoilerplateApp(
      themeModeNotifier: themeModeNotifier,
      localeController: localeController,
    ),
  );
}
