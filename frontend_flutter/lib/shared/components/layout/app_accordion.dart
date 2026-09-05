import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

class AppAccordionItem {
  final String value;
  final String title;
  final Widget child;

  const AppAccordionItem({
    required this.value,
    required this.title,
    required this.child,
  });
}

class AppAccordion extends StatelessWidget {
  final List<AppAccordionItem> items;
  final double width;

  const AppAccordion({
    super.key,
    required this.items,
    this.width = 300,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      child: ShadAccordion<String>(
        children: items.map((item) {
          return ShadAccordionItem<String>(
            value: item.value,
            underlineTitleOnHover: false,
            title: Text(item.title),
            child: item.child,
          );
        }).toList(),
      ),
    );
  }
}
