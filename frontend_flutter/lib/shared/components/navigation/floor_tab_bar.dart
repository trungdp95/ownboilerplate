import 'package:flutter/material.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/constants/app_sizes.dart';
import '../../../core/config/theme_provider.dart';
import '../overlays/app_tooltip.dart';

class FloorTabBar extends StatelessWidget {
  final List<String> floorNames;

  /// Id thật của từng tầng, cùng thứ tự với [floorNames] — chỉ dùng làm
  /// `Key` cho từng thẻ tầng để giữ đúng state đang sửa tên (nếu có) khi
  /// danh sách tầng đổi thứ tự/refresh nền, không dùng để hiển thị. Có thể
  /// bỏ trống (dùng index làm key) ở nơi không hỗ trợ sửa tên (VD: dialog
  /// chuyển/gộp bàn chỉ hiển thị để chọn, không bật [isEditing]).
  final List<String>? floorIds;
  final int activeIndex;
  final ValueChanged<int> onSelect;
  final VoidCallback onAddFloor;

  /// Chế độ sửa sơ đồ bàn (`HomeController.isEditing`) — chỉ cho phép đổi
  /// tên (nhấp đúp)/xoá tầng khi đang ở chế độ này.
  final bool isEditing;

  /// `(index, newName)` — gọi khi người dùng sửa xong tên 1 tầng.
  final void Function(int index, String newName)? onRename;

  /// Gọi khi bấm nút xoá 1 tầng — nơi gọi (View) tự quyết định có cần hỏi
  /// xác nhận hay không (tầng còn bàn thì phải xác nhận), component này chỉ
  /// phát sự kiện.
  final ValueChanged<int>? onDeleteRequested;

  const FloorTabBar({
    super.key,
    required this.floorNames,
    this.floorIds,
    required this.activeIndex,
    required this.onSelect,
    required this.onAddFloor,
    this.isEditing = false,
    this.onRename,
    this.onDeleteRequested,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final surface = isDark ? AppColors.darkSurface : AppColors.surface;
    final border = isDark ? AppColors.darkBorder : AppColors.border;
    final primary = isDark ? AppColors.primaryLight : AppColors.primary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppSizes.paddingSm, vertical: 6),
      decoration: BoxDecoration(
        color: surface,
        border: Border(bottom: BorderSide(color: border)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (int i = 0; i < floorNames.length; i++) ...[
                    _FloorTab(
                      key: ValueKey(floorIds != null ? floorIds![i] : i),
                      label: floorNames[i],
                      isActive: i == activeIndex,
                      isEditing: isEditing,
                      onTap: () => onSelect(i),
                      onRename: onRename == null
                          ? null
                          : (name) => onRename!(i, name),
                      onDeleteRequested: onDeleteRequested == null
                          ? null
                          : () => onDeleteRequested!(i),
                    ),
                    const SizedBox(width: 6),
                  ],
                ],
              ),
            ),
          ),
          IconButton(
            icon: Icon(Icons.add_circle_outline, size: 20, color: primary),
            onPressed: onAddFloor,
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
            padding: EdgeInsets.zero,
          ),
        ],
      ),
    );
  }
}

class _FloorTab extends StatefulWidget {
  final String label;
  final bool isActive;
  final bool isEditing;
  final VoidCallback onTap;
  final ValueChanged<String>? onRename;
  final VoidCallback? onDeleteRequested;

  const _FloorTab({
    super.key,
    required this.label,
    required this.isActive,
    required this.isEditing,
    required this.onTap,
    this.onRename,
    this.onDeleteRequested,
  });

  @override
  State<_FloorTab> createState() => _FloorTabState();
}

class _FloorTabState extends State<_FloorTab> {
  bool _isRenaming = false;
  late TextEditingController _ctrl;
  late FocusNode _focus;

  @override
  void initState() {
    super.initState();
    _ctrl = TextEditingController(text: widget.label);
    _focus = FocusNode();
  }

  @override
  void didUpdateWidget(_FloorTab oldWidget) {
    super.didUpdateWidget(oldWidget);
    // Tên đổi từ nguồn khác (làm mới nền / rollback) trong lúc KHÔNG đang
    // sửa tay — đồng bộ lại text field để lần sau bấm sửa thấy đúng giá
    // trị mới nhất, không đè lên nếu người dùng đang gõ dở.
    if (!_isRenaming && oldWidget.label != widget.label) {
      _ctrl.text = widget.label;
    }
    if (!widget.isEditing && oldWidget.isEditing) {
      _isRenaming = false;
    }
  }

  @override
  void dispose() {
    _ctrl.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _startRenaming() {
    if (widget.onRename == null) return;
    _ctrl.text = widget.label;
    setState(() => _isRenaming = true);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _focus.requestFocus();
      _ctrl.selection = TextSelection(
        baseOffset: 0,
        extentOffset: _ctrl.text.length,
      );
    });
  }

  void _finishRenaming() {
    if (!_isRenaming) return;
    setState(() => _isRenaming = false);
    final value = _ctrl.text.trim();
    if (value.isNotEmpty && value != widget.label) {
      widget.onRename?.call(value);
    } else {
      _ctrl.text = widget.label;
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final primary = isDark ? AppColors.primaryLight : AppColors.primary;
    final border = isDark ? AppColors.darkBorder : AppColors.border;
    final textSecondary = isDark ? AppColors.darkTextSecondary : AppColors.textSecondary;
    final textHint = isDark ? AppColors.darkTextHint : AppColors.textHint;
    if (_isRenaming) {
      return SizedBox(
        width: 140,
        child: TextField(
          controller: _ctrl,
          focusNode: _focus,
          autofocus: true,
          style: AppTextStyles.label.copyWith(
            color: primary,
            fontWeight: FontWeight.w700,
          ),
          decoration: const InputDecoration(
            isDense: true,
            contentPadding: EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            border: OutlineInputBorder(),
          ),
          onSubmitted: (_) => _finishRenaming(),
          onTapOutside: (_) => _finishRenaming(),
        ),
      );
    }

    Widget tab = Material(
      color: widget.isActive ? primary.withValues(alpha: isDark ? 0.2 : 0.1) : Colors.transparent,
      borderRadius: BorderRadius.circular(AppSizes.radiusSm),
      child: InkWell(
        onTap: widget.onTap,
        onDoubleTap: widget.isEditing ? _startRenaming : null,
        borderRadius: BorderRadius.circular(AppSizes.radiusSm),
        child: Container(
          padding: EdgeInsets.only(
            left: 12,
            right: widget.isEditing && widget.onDeleteRequested != null ? 4 : 12,
            top: 8,
            bottom: 8,
          ),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppSizes.radiusSm),
            border: Border.all(color: widget.isActive ? primary : border),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                widget.label,
                style: AppTextStyles.label.copyWith(
                  color: widget.isActive ? primary : textSecondary,
                  fontWeight: widget.isActive ? FontWeight.w700 : FontWeight.w500,
                ),
              ),
              if (widget.isEditing && widget.onDeleteRequested != null) ...[
                const SizedBox(width: 2),
                InkWell(
                  onTap: widget.onDeleteRequested,
                  borderRadius: BorderRadius.circular(AppSizes.radiusSm),
                  child: Padding(
                    padding: const EdgeInsets.all(4),
                    child: Icon(Icons.close, size: 14, color: textHint),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );

    if (widget.isEditing && widget.onRename != null) {
      tab = AppTooltip(message: 'Nhấp đúp để sửa tên', child: tab);
    }
    return tab;
  }
}
