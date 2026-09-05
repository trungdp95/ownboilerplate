import 'package:flutter/material.dart';
import '../../../core/theme/app_colors.dart';

class AppScaffold extends StatelessWidget {
  final Widget body;
  final String? title;
  final List<Widget>? actions;
  final Widget? drawer;
  final int? currentIndex;
  final ValueChanged<int>? onTabChange;
  final List<Widget>? tabs;

  const AppScaffold({
    super.key,
    required this.body,
    this.title,
    this.actions,
    this.drawer,
    this.currentIndex,
    this.onTabChange,
    this.tabs,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: title != null
          ? AppBar(
              title: Text(title!),
              actions: actions,
            )
          : null,
      drawer: drawer,
      body: body,
      bottomNavigationBar: tabs != null
          ? BottomNavigationBar(
              currentIndex: currentIndex ?? 0,
              onTap: onTabChange,
              selectedItemColor: AppColors.primary,
              unselectedItemColor: AppColors.textSecondary,
              items: tabs!
                  .map((tab) => BottomNavigationBarItem(
                        icon: tab,
                        label: '',
                      ))
                  .toList(),
            )
          : null,
    );
  }
}
