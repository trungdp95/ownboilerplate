import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

class AppProgress extends StatelessWidget {
  final double? value;
  final double width;

  const AppProgress({
    super.key,
    this.value,
    this.width = 180,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      child: ShadProgress(value: value),
    );
  }
}
