import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

class AppAlertDialog {
  static Future<T?> show<T>(BuildContext context, {
    required String title,
    String? description,
    required List<Widget> actions,
  }) {
    return showShadDialog(
      context: context,
      builder: (context) => ShadDialog.alert(
        title: Text(title),
        description: description != null ? Text(description) : null,
        actions: actions,
      ),
    );
  }
}
