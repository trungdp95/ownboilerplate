import 'package:flutter/material.dart';
import '../../../core/config/theme_provider.dart';
import '../../../core/constants/app_sizes.dart';
import '../../../core/theme/app_colors.dart';
import '../indicators/loading_indicator.dart';

class AppImage extends StatelessWidget {
  final String? url;
  final String? placeholderAsset;
  final double width;
  final double height;
  final BoxFit fit;
  final double borderRadius;

  const AppImage({
    super.key,
    this.url,
    this.placeholderAsset,
    this.width = double.infinity,
    this.height = 200,
    this.fit = BoxFit.cover,
    this.borderRadius = AppSizes.radiusSm,
  });

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(borderRadius),
      child: url != null && url!.isNotEmpty
          ? Image.network(
              url!,
              width: width,
              height: height,
              fit: fit,
              errorBuilder: (_, _, _) => _placeholder(context),
              loadingBuilder: (_, child, progress) {
                if (progress == null) return child;
                return const LoadingIndicator(size: 28);
              },
            )
          : _placeholder(context),
    );
  }

  Widget _placeholder(BuildContext context) {
    final isDark = ThemeProvider.of(context).isDark;
    // DARK THEME: bỏ hardcode `Colors.grey` — bg `#1E293B`, icon `#64748B`
    // theo mã màu được giao, không dùng xám trung tính chung cho cả 2 theme
    // nữa (từng làm placeholder ảnh trắng xoá trên nền tối).
    return Container(
      width: width,
      height: height,
      color: isDark ? AppColors.darkBtnSecondaryBg : Colors.grey[200],
      child: Icon(
        Icons.image,
        color: isDark ? AppColors.darkInputPlaceholder : Colors.grey,
        size: 48,
      ),
    );
  }
}
