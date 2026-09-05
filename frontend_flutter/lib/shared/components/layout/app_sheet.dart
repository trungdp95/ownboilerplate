import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

class AppSheet {
  static Future<T?> show<T>(BuildContext context, {
    required String title,
    String? description,
    Widget? child,
  }) {
    return showShadSheet(
      context: context,
      builder: (context) => ShadSheet(
        title: Text(title),
        description: description != null ? Text(description) : null,
        child: child != null
            ? Padding(
                padding: const EdgeInsets.all(16),
                child: child,
              )
            : null,
      ),
    );
  }
}
