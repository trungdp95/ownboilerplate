import 'package:flutter/material.dart';

class DraggableOverlay extends StatelessWidget {
  final Widget child;
  final double left;
  final double top;
  final VoidCallback? onTap;
  final VoidCallback? onPanStart;
  final void Function(DragUpdateDetails)? onPanUpdate;
  final VoidCallback? onPanEnd;
  final bool disabled;

  const DraggableOverlay({
    super.key,
    required this.child,
    required this.left,
    required this.top,
    this.onTap,
    this.onPanStart,
    this.onPanUpdate,
    this.onPanEnd,
    this.disabled = false,
  });

  @override
  Widget build(BuildContext context) {
    return Positioned(
      left: left,
      top: top,
      child: GestureDetector(
        onTap: disabled ? null : onTap,
        onPanStart: disabled ? null : (_) => onPanStart?.call(),
        onPanUpdate: disabled ? null : onPanUpdate,
        onPanEnd: disabled ? null : (_) => onPanEnd?.call(),
        child: child,
      ),
    );
  }
}
