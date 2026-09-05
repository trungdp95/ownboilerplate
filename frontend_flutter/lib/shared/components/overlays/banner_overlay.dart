import 'dart:async';
import 'package:flutter/material.dart';
import '../../../core/constants/app_sizes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';

class BannerOverlay {
  static final List<OverlayEntry> _entries = [];

  /// Banner lỗi chuẩn (nền đỏ `AppColors.danger`) — dùng cho mọi lỗi thao
  /// tác nền (optimistic update thất bại, xem `BaseController.runOptimistic`)
  /// và lỗi thanh toán, để thống nhất 1 kiểu hiển thị thay vì mỗi màn hình
  /// tự dựng `Container` riêng.
  static void showError(BuildContext context, String message) {
    show(
      context: context,
      duration: const Duration(seconds: 3),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(
          horizontal: AppSizes.paddingMd,
          vertical: AppSizes.paddingSm,
        ),
        color: AppColors.danger,
        child: DefaultTextStyle(
          style: AppTextStyles.bodyMedium.copyWith(color: Colors.white),
          child: Text(message),
        ),
      ),
    );
  }

  static void show({
    required BuildContext context,
    required Widget child,
    Duration? duration,
    bool dismissible = true,
  }) {
    OverlayEntry? entry;
    void remove() {
      final e = entry;
      if (e != null) {
        e.remove();
        _entries.remove(e);
        entry = null;
      }
    }
    final overlayEntry = OverlayEntry(
      builder: (_) => _BannerOverlayWrapper(
        duration: duration,
        dismissible: dismissible,
        onDismiss: remove,
        child: child,
      ),
    );
    entry = overlayEntry;
    _entries.add(overlayEntry);
    Overlay.of(context).insert(overlayEntry);
  }

  static void hideAll() {
    for (final e in _entries.reversed) {
      e.remove();
    }
    _entries.clear();
  }
}

class _BannerOverlayWrapper extends StatefulWidget {
  final Widget child;
  final Duration? duration;
  final bool dismissible;
  final VoidCallback onDismiss;

  const _BannerOverlayWrapper({
    this.duration,
    this.dismissible = true,
    required this.onDismiss,
    required this.child,
  });

  @override
  State<_BannerOverlayWrapper> createState() => _BannerOverlayWrapperState();
}

class _BannerOverlayWrapperState extends State<_BannerOverlayWrapper>
    with SingleTickerProviderStateMixin {
  late AnimationController _ctrl;
  late Animation<Offset> _slide;
  Timer? _autoDismissTimer;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(vsync: this, duration: const Duration(milliseconds: 300));
    _slide = Tween<Offset>(begin: const Offset(0, -1), end: Offset.zero).animate(
      CurvedAnimation(parent: _ctrl, curve: Curves.easeOutCubic),
    );
    _ctrl.forward();
    if (widget.duration != null) {
      // Timer (thay vì Future.delayed) để có thể huỷ trong dispose — tránh
      // gọi lại AnimationController sau khi banner đã bị đóng sớm (tap để
      // tắt tay trước khi hết `duration`).
      _autoDismissTimer = Timer(widget.duration!, _dismiss);
    }
  }

  @override
  void dispose() {
    _autoDismissTimer?.cancel();
    _ctrl.dispose();
    super.dispose();
  }

  void _dismiss() {
    if (!mounted) return;
    _ctrl.reverse().then((_) => widget.onDismiss());
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: widget.dismissible ? _dismiss : null,
      child: Container(
        alignment: Alignment.topCenter,
        color: Colors.transparent,
        child: SlideTransition(
          position: _slide,
          child: widget.child,
        ),
      ),
    );
  }
}
