import 'package:flutter/material.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/theme/app_colors.dart';

class LoadingIndicator extends StatefulWidget {
  final double size;
  final Color? color;
  final Color? inactiveColor;

  const LoadingIndicator({super.key, this.size = 24, this.color, this.inactiveColor});

  @override
  State<LoadingIndicator> createState() => _LoadingIndicatorState();
}

class _LoadingIndicatorState extends State<LoadingIndicator>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    // DARK THEME: dot "active" `#10B981`, dot "inactive" `#334155` (yêu cầu
    // cụ thể) — trước đây chỉ có 1 màu duy nhất (mặc định `AppColors.primary`,
    // sai theme) rồi tự mờ dần qua alpha, không có khái niệm 2 màu tách biệt.
    final activeColor = widget.color ?? (isDark ? AppColors.darkBtnPrimaryBg : AppColors.primary);
    final inactiveColor = widget.inactiveColor ?? (isDark ? AppColors.darkBtnSecondaryHover : activeColor);

    return Center(
      child: SizedBox(
        width: widget.size,
        height: widget.size,
        child: AnimatedBuilder(
          animation: _controller,
          builder: (context, child) {
            return CustomPaint(
              size: Size(widget.size, widget.size),
              painter: _ThreeDotSpinnerPainter(
                progress: _controller.value,
                activeColor: activeColor,
                inactiveColor: inactiveColor,
              ),
            );
          },
        ),
      ),
    );
  }
}

class _ThreeDotSpinnerPainter extends CustomPainter {
  final double progress;
  final Color activeColor;
  final Color inactiveColor;

  _ThreeDotSpinnerPainter({
    required this.progress,
    required this.activeColor,
    required this.inactiveColor,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final dotRadius = size.width * 0.12;
    final centerY = size.height / 2;
    final spacing = size.width * 0.25;

    for (var i = 0; i < 3; i++) {
      final phase = (progress + i / 3) % 1.0;
      final scale = 0.3 + 0.7 * (phase < 0.5 ? phase * 2 : 2 * (1 - phase));

      final offset = -spacing + i * spacing;
      final x = size.width / 2 + offset;

      canvas.drawCircle(
        Offset(x, centerY),
        dotRadius * scale,
        Paint()..color = Color.lerp(inactiveColor, activeColor, scale)!,
      );
    }
  }

  @override
  bool shouldRepaint(_ThreeDotSpinnerPainter oldDelegate) =>
      oldDelegate.progress != progress;
}
