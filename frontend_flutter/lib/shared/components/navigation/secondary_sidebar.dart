import 'package:flutter/material.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_text_styles.dart';
import '../../../core/config/theme_provider.dart';

class SecondarySidebarItem {
  final String label;
  final IconData icon;
  final bool isActive;
  final VoidCallback? onTap;

  const SecondarySidebarItem({
    required this.label,
    required this.icon,
    this.isActive = false,
    this.onTap,
  });
}

class SecondarySidebar extends StatefulWidget {
  final String title;
  final List<SecondarySidebarItem> items;
  final bool initiallyExpanded;
  final double expandedWidth;
  final double collapsedWidth;
  final ValueChanged<bool>? onExpandedChanged;

  const SecondarySidebar({
    super.key,
    required this.title,
    required this.items,
    this.initiallyExpanded = true,
    this.expandedWidth = 200.0,
    this.collapsedWidth = 56.0,
    this.onExpandedChanged,
  });

  @override
  State<SecondarySidebar> createState() => _SecondarySidebarState();
}

class _SecondarySidebarState extends State<SecondarySidebar> {
  late bool _isExpanded = widget.initiallyExpanded;

  void _toggle() {
    setState(() => _isExpanded = !_isExpanded);
    widget.onExpandedChanged?.call(_isExpanded);
  }

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final bg = isDark ? AppColors.darkSurface : AppColors.surface;
    final border = isDark ? AppColors.darkBorder : AppColors.border;

    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      curve: Curves.easeInOut,
      width: _isExpanded ? widget.expandedWidth : widget.collapsedWidth,
      decoration: BoxDecoration(
        color: bg,
        border: Border(left: BorderSide(color: border)),
      ),
      child: Column(
        children: [
          _Header(isExpanded: _isExpanded, title: widget.title, onToggle: _toggle),
          Expanded(
            child: SingleChildScrollView(
              child: Column(
                children: [
                  for (final item in widget.items)
                    _SecondaryItem(item: item, isExpanded: _isExpanded),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Header extends StatelessWidget {
  final bool isExpanded;
  final String title;
  final VoidCallback onToggle;

  const _Header({required this.isExpanded, required this.title, required this.onToggle});

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final border = isDark ? AppColors.darkBorder : AppColors.border;
    return Container(
      height: 48,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: border))),
      child: Row(
        mainAxisAlignment: isExpanded ? MainAxisAlignment.spaceBetween : MainAxisAlignment.center,
        children: [
          if (isExpanded)
            Expanded(
              child: Text(
                title,
                overflow: TextOverflow.ellipsis,
                style: AppTextStyles.caption.copyWith(
                  fontWeight: FontWeight.w700,
                  color: isDark ? AppColors.darkTextHint : AppColors.textHint,
                ),
              ),
            ),
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: onToggle,
              borderRadius: BorderRadius.circular(6),
              child: Padding(
                padding: const EdgeInsets.all(6),
                child: AnimatedRotation(
                  turns: isExpanded ? 0 : 0.5,
                  duration: const Duration(milliseconds: 200),
                  child: Icon(
                    Icons.chevron_right_rounded,
                    size: 18,
                    color: isDark ? AppColors.darkTextSecondary : AppColors.textSecondary,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _SecondaryItem extends StatelessWidget {
  final SecondarySidebarItem item;
  final bool isExpanded;

  const _SecondaryItem({required this.item, required this.isExpanded});

  @override
  Widget build(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    final activeColor = isDark ? AppColors.primaryLight : AppColors.primary;
    final inactiveColor = isDark ? AppColors.darkTextSecondary : AppColors.textSecondary;
    final color = item.isActive ? activeColor : inactiveColor;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: item.onTap,
        child: Container(
          height: 40,
          margin: const EdgeInsets.symmetric(horizontal: 8, vertical: 1),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(6),
            color: item.isActive
                ? (isDark ? AppColors.primaryLight.withValues(alpha: 0.15) : AppColors.primary.withValues(alpha: 0.08))
                : null,
          ),
          child: LayoutBuilder(
            builder: (context, constraints) {
              // Base decisions on the live animated width, not the target
              // isExpanded flag, so layout never asks for more space than
              // AnimatedContainer has actually granted mid-animation.
              final canShowLabel = isExpanded && constraints.maxWidth > 70;
              return Padding(
                padding: EdgeInsets.symmetric(horizontal: canShowLabel ? 10 : 0),
                child: Align(
                  alignment: canShowLabel ? Alignment.centerLeft : Alignment.center,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(item.icon, size: 18, color: color),
                      if (canShowLabel) ...[
                        const SizedBox(width: 10),
                        Flexible(
                          child: Text(
                            item.label,
                            overflow: TextOverflow.ellipsis,
                            style: AppTextStyles.label.copyWith(
                              fontWeight: item.isActive ? FontWeight.w600 : FontWeight.w400,
                              color: color,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
