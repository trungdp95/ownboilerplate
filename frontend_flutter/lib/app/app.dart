import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../core/config/theme_mode_notifier.dart';
import '../core/config/theme_provider.dart';
import '../core/i18n/locale_controller.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_theme.dart';
import '../l10n/generated/app_localizations.dart';

class BoilerplateApp extends StatelessWidget {
  final ThemeModeNotifier themeModeNotifier;
  final LocaleController localeController;

  const BoilerplateApp({
    super.key,
    required this.themeModeNotifier,
    required this.localeController,
  });

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([themeModeNotifier, localeController]),
      builder: (context, _) {
        final isDark = themeModeNotifier.isDark;
        return ThemeProvider(
          notifier: themeModeNotifier,
          child: ShadTheme(
            data: isDark
                ? ShadThemeData(
                    brightness: Brightness.dark,
                    colorScheme: const ShadColorScheme(
                      background: AppColors.darkBackground,
                      foreground: AppColors.darkTextPrimary,
                      card: AppColors.darkSurface,
                      cardForeground: AppColors.darkTextPrimary,
                      popover: AppColors.darkSurface,
                      popoverForeground: AppColors.darkTextPrimary,
                      primary: AppColors.primaryLight,
                      primaryForeground: Colors.white,
                      secondary: AppColors.primaryLight,
                      secondaryForeground: Colors.white,
                      muted: AppColors.darkDivider,
                      mutedForeground: AppColors.darkTextSecondary,
                      accent: AppColors.accentLight,
                      accentForeground: Colors.white,
                      destructive: AppColors.error,
                      destructiveForeground: Colors.white,
                      border: AppColors.darkBorder,
                      input: AppColors.darkBorder,
                      ring: AppColors.primaryLight,
                      selection: AppColors.primaryLight,
                    ),
                  )
                : ShadThemeData(
                    brightness: Brightness.light,
                    colorScheme: const ShadColorScheme(
                      background: AppColors.background,
                      foreground: AppColors.textPrimary,
                      card: AppColors.surface,
                      cardForeground: AppColors.textPrimary,
                      popover: AppColors.surface,
                      popoverForeground: AppColors.textPrimary,
                      primary: AppColors.primary,
                      primaryForeground: Colors.white,
                      secondary: AppColors.primaryLight,
                      secondaryForeground: Colors.white,
                      muted: AppColors.divider,
                      mutedForeground: AppColors.textSecondary,
                      accent: AppColors.accent,
                      accentForeground: Colors.white,
                      destructive: AppColors.error,
                      destructiveForeground: Colors.white,
                      border: AppColors.border,
                      input: AppColors.border,
                      ring: AppColors.primary,
                      selection: AppColors.primary,
                    ),
                  ),
            child: MaterialApp(
              debugShowCheckedModeBanner: false,
              onGenerateTitle: (context) =>
                  AppLocalizations.of(context).appTitle,
              theme: AppTheme.lightTheme,
              darkTheme: AppTheme.darkTheme,
              themeMode: themeModeNotifier.mode,
              locale: localeController.locale,
              supportedLocales: LocaleController.supportedLocales,
              localizationsDelegates: AppLocalizations.localizationsDelegates,
              home: _HomeView(localeController: localeController),
            ),
          ),
        );
      },
    );
  }
}

class _HomeView extends StatelessWidget {
  const _HomeView({required this.localeController});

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
            onSelected: (code) => localeController.setLanguageCode(code),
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
