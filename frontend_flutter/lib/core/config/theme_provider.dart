import 'package:flutter/material.dart';
import 'theme_mode_notifier.dart';

class ThemeProvider extends InheritedNotifier<ThemeModeNotifier> {
  const ThemeProvider({
    super.key,
    required ThemeModeNotifier notifier,
    required super.child,
  }) : super(notifier: notifier);

  static ThemeModeNotifier of(BuildContext context) {
    final provider = context.dependOnInheritedWidgetOfExactType<ThemeProvider>();
    assert(provider != null, 'No ThemeProvider found in context');
    return provider!.notifier!;
  }
}
