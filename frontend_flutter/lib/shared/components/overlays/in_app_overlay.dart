import 'package:flutter/material.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';

class InAppOverlay {
  static Future<T?> show<T>({
    required BuildContext context,
    required WidgetBuilder builder,
    bool barrierDismissible = true,
  }) {
    return showGeneralDialog<T>(
      context: context,
      barrierDismissible: barrierDismissible,
      barrierLabel: 'In-app overlay',
      barrierColor: const Color(0x88000000),
      transitionDuration: const Duration(milliseconds: 250),
      pageBuilder: (context, animation, secondaryAnimation) {
        return PopScope(canPop: barrierDismissible, child: builder(context));
      },
      transitionBuilder: (context, animation, secondaryAnimation, child) {
        final scaleAnim = CurvedAnimation(
          parent: animation,
          curve: const Interval(0, 0.6, curve: Curves.easeOutBack),
        );
        return AnimatedBuilder(
          animation: animation,
          builder: (context, _) => Opacity(
            opacity: animation.value,
            child: Transform.scale(scale: scaleAnim.value, child: child),
          ),
        );
      },
    );
  }
}

class SetupOverlayContent extends StatelessWidget {
  final IconData icon;
  final String title;
  final String message;
  final String actionLabel;
  final VoidCallback? onAction;
  final String? dismissLabel;
  final VoidCallback? onDismiss;

  const SetupOverlayContent({
    super.key,
    this.icon = Icons.settings_applications,
    required this.title,
    required this.message,
    required this.actionLabel,
    this.onAction,
    this.dismissLabel,
    this.onDismiss,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final surface = isDark ? AppColors.darkSurface : AppColors.surface;
    final primary = isDark ? AppColors.primaryLight : AppColors.primary;
    final titleColor = isDark ? AppColors.darkTextPrimary : AppColors.textPrimary;
    final messageColor = isDark ? AppColors.darkTextSecondary : AppColors.textSecondary;
    return Center(
      child: Card(
        color: surface,
        margin: const EdgeInsets.all(32),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 48, color: primary),
              const SizedBox(height: 16),
              Text(
                title,
                style: AppTextStyles.titleLarge.copyWith(color: titleColor),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              Text(
                message,
                style: AppTextStyles.bodyMedium.copyWith(color: messageColor),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              ElevatedButton(onPressed: onAction, child: Text(actionLabel)),
              if (dismissLabel != null && onDismiss != null) ...[
                const SizedBox(height: 8),
                TextButton(onPressed: onDismiss, child: Text(dismissLabel!)),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
