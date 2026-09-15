import 'package:flutter/material.dart';

import '../../../../core/i18n/locale_controller.dart';
import '../../../../l10n/generated/app_localizations.dart';

/// Minimal feature screen demonstrating an assembled application home.
class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key, required this.localeController});

  final LocaleController localeController;

  @override
  Widget build(BuildContext context) {
    final strings = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(
        title: Text(strings.appTitle),
        actions: [
          PopupMenuButton<String>(
            tooltip: strings.language,
            onSelected: localeController.setLanguageCode,
            itemBuilder: (context) => [
              PopupMenuItem(
                value: 'system',
                child: Text(strings.languageSystem),
              ),
              PopupMenuItem(
                value: 'vi',
                child: Text(strings.languageVietnamese),
              ),
              PopupMenuItem(value: 'en', child: Text(strings.languageEnglish)),
            ],
          ),
        ],
      ),
      body: Center(
        child: Text(strings.boilerplateWelcome, textAlign: TextAlign.center),
      ),
    );
  }
}
