import 'package:flutter/material.dart';

class SidebarDestination {
  final String label;
  final IconData icon;
  final IconData activeIcon;
  final String route;

  const SidebarDestination({
    required this.label,
    required this.icon,
    required this.activeIcon,
    required this.route,
  });
}

const sidebarWidth = 220.0;

class SidebarDestinations {
  SidebarDestinations._();

  static const List<SidebarDestination> main = [
    SidebarDestination(
      label: 'Màn hình chính',
      icon: Icons.home_outlined,
      activeIcon: Icons.home_rounded,
      route: '/home',
    ),
    SidebarDestination(
      label: 'Cart',
      icon: Icons.shopping_cart_outlined,
      activeIcon: Icons.shopping_cart_rounded,
      route: '/cart',
    ),
    SidebarDestination(
      label: 'Orders',
      icon: Icons.receipt_long_outlined,
      activeIcon: Icons.receipt_long_rounded,
      route: '/orders',
    ),
    SidebarDestination(
      label: 'Profile',
      icon: Icons.person_outline,
      activeIcon: Icons.person_rounded,
      route: '/profile',
    ),
  ];

  static const List<SidebarDestination> advanced = [
    SidebarDestination(
      label: 'Kho SP',
      icon: Icons.inventory_2_outlined,
      activeIcon: Icons.inventory_2_rounded,
      route: '/products',
    ),
    SidebarDestination(
      label: 'Công thức định lượng',
      icon: Icons.science_outlined,
      activeIcon: Icons.science_rounded,
      route: '/recipes',
    ),
    SidebarDestination(
      label: 'Hao hụt nguyên liệu',
      icon: Icons.trending_down_rounded,
      activeIcon: Icons.trending_down_rounded,
      route: '/materials/waste',
    ),
  ];

  static const List<SidebarDestination> dev = [
    SidebarDestination(
      label: 'Playground',
      icon: Icons.widgets_outlined,
      activeIcon: Icons.widgets_rounded,
      route: '/playground',
    ),
  ];
}
