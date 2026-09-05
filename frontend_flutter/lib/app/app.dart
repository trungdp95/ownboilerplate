import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../core/config/theme_mode_notifier.dart';
import '../core/config/theme_provider.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_theme.dart';

class BoilerplateApp extends StatelessWidget {
  final ThemeModeNotifier themeModeNotifier;

  const BoilerplateApp({super.key, required this.themeModeNotifier});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: themeModeNotifier,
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
              title: 'Flutter Boilerplate',
              theme: AppTheme.lightTheme,
              darkTheme: AppTheme.darkTheme,
              themeMode: themeModeNotifier.mode,
              home: const _HomeView(),
            ),
          ),
        );
      },
    );
  }
}

class _HomeView extends StatelessWidget {
  const _HomeView();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Flutter Boilerplate')),
      body: const Center(
        child: Text(
          'Add your features in lib/features/ — shared components live in lib/shared/components/.',
          textAlign: TextAlign.center,
        ),
      ),
    );
  }
}
