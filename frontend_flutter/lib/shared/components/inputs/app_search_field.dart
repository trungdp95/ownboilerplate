import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

class AppSearchField extends StatelessWidget {
  final String? hint;
  final TextEditingController? controller;
  final ValueChanged<String>? onChanged;

  const AppSearchField({
    super.key,
    this.hint,
    this.controller,
    this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return ShadInput(
      controller: controller,
      placeholder: hint != null ? Text(hint!) : null,
      leading: const Padding(
        padding: EdgeInsets.only(left: 4, right: 8),
        child: Icon(LucideIcons.search, size: 18),
      ),
      onChanged: onChanged,
    );
  }
}
