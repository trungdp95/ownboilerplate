import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Configuration for authentication system in Flutter.
/// Allows customization of roles, PIN code, biometric, and multi-tenant settings.
class AuthConfig {
  /// List of available roles in the system
  final List<String> roles;
  
  /// Default role for new users
  final String defaultRole;
  
  /// Enable PIN code feature (for approving actions like cancel order/table)
  final bool enablePinCode;
  
  /// Enable biometric authentication (fingerprint/face)
  final bool enableBiometric;
  
  /// Enable multi-tenant support (Shop/ShopMember)
  final bool enableMultiTenant;
  
  /// Enable 2FA (future feature)
  final bool enable2fa;
  
  /// Minimum PIN length
  final int pinMinLength;
  
  /// Maximum PIN length
  final int pinMaxLength;
  
  const AuthConfig({
    this.roles = const ['ADMIN', 'MANAGER', 'STAFF', 'CASHIER'],
    this.defaultRole = 'STAFF',
    this.enablePinCode = true,
    this.enableBiometric = true,
    this.enableMultiTenant = true,
    this.enable2fa = false,
    this.pinMinLength = 4,
    this.pinMaxLength = 6,
  });
  
  /// Check if a role is valid
  bool isValidRole(String role) => roles.contains(role);
  
  /// Get roles that can set PIN code
  List<String> get pinCodeRoles => enablePinCode 
      ? ['ADMIN', 'MANAGER']
      : [];
  
  /// Copy with modified values
  AuthConfig copyWith({
    List<String>? roles,
    String? defaultRole,
    bool? enablePinCode,
    bool? enableBiometric,
    bool? enableMultiTenant,
    bool? enable2fa,
    int? pinMinLength,
    int? pinMaxLength,
  }) {
    return AuthConfig(
      roles: roles ?? this.roles,
      defaultRole: defaultRole ?? this.defaultRole,
      enablePinCode: enablePinCode ?? this.enablePinCode,
      enableBiometric: enableBiometric ?? this.enableBiometric,
      enableMultiTenant: enableMultiTenant ?? this.enableMultiTenant,
      enable2fa: enable2fa ?? this.enable2fa,
      pinMinLength: pinMinLength ?? this.pinMinLength,
      pinMaxLength: pinMaxLength ?? this.pinMaxLength,
    );
  }
}

/// Global provider for AuthConfig
/// Override this in your app to customize authentication behavior
final authConfigProvider = Provider<AuthConfig>((ref) {
  return const AuthConfig(
    roles: ['ADMIN', 'MANAGER', 'STAFF', 'CASHIER'],
    defaultRole: 'STAFF',
    enablePinCode: true,
    enableBiometric: true,
    enableMultiTenant: true,
  );
});
