import 'package:flutter/material.dart';
import '../../../core/constants/app_sizes.dart';
import '../indicators/loading_indicator.dart';

class LoadingDialog {
  static void show(BuildContext context, {String message = 'Đang xử lý...'}) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppSizes.radiusMd),
        ),
        content: Row(
          children: [
            const LoadingIndicator(size: 24),
            const SizedBox(width: AppSizes.paddingMd),
            Text(message),
          ],
        ),
      ),
    );
  }

  static void hide(BuildContext context) {
    Navigator.of(context, rootNavigator: true).pop();
  }
}
