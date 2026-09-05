import 'package:flutter/material.dart';
import '../cards/app_card.dart';
import '../../../core/constants/app_sizes.dart';
import '../../../core/theme/app_colors.dart';

class AddTableButton extends StatelessWidget {
  final VoidCallback? onPressed;

  const AddTableButton({super.key, this.onPressed});

  @override
  Widget build(BuildContext context) {
    return AppCard(
      padding: const EdgeInsets.all(AppSizes.paddingSm),
      onTap: onPressed,
      child: const Icon(Icons.add, color: AppColors.primary),
    );
  }
}
