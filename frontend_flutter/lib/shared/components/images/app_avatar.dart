import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

class AppAvatar extends StatelessWidget {
  final String? url;
  final String? initials;
  final double size;

  const AppAvatar({
    super.key,
    this.url,
    this.initials,
    this.size = 48,
  });

  @override
  Widget build(BuildContext context) {
    return ShadAvatar(
      url,
      placeholder: initials != null ? Text(initials!) : null,
      size: Size(size, size),
    );
  }
}
