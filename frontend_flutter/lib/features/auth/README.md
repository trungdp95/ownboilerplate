# Auth Boilerplate - Flutter

Multi-tenant authentication boilerplate for Flutter with Riverpod state management.

## Features

- **Multi-tenant support**: Shop context in JWT
- **Customizable roles**: Configure roles via AuthConfig
- **OTP password reset**: Email-based OTP flow
- **PIN code**: Optional PIN for approving sensitive actions
- **Biometric auth**: Fingerprint/face unlock
- **Session management**: Persistent session with SharedPreferences
- **Token refresh**: Automatic token refresh

## Installation

Add to your `pubspec.yaml`:

```yaml
dependencies:
  flutter_riverpod: ^2.4.0
  shared_preferences: ^2.2.0
  http: ^1.1.0
```

## Configuration

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:auth_boilerplate/features/auth/config/auth_config.dart';

void main() {
  runApp(
    ProviderScope(
      overrides: [
        authConfigProvider.overrideWithValue(
          const AuthConfig(
            roles: ['ADMIN', 'MANAGER', 'STAFF', 'CASHIER'],
            defaultRole: 'STAFF',
            enablePinCode: true,
            enableBiometric: true,
            enableMultiTenant: true,
          ),
        ),
      ],
      child: MyApp(),
    ),
  );
}
```

## AuthConfig

```dart
class AuthConfig {
  final List<String> roles;
  final String defaultRole;
  final bool enablePinCode;
  final bool enableBiometric;
  final bool enableMultiTenant;
  final bool enable2fa;
  final int pinMinLength;
  final int pinMaxLength;
}
```

## Usage

### Login

```dart
final auth = ref.read(authProvider.notifier);
await auth.login(email, password);
```

### Register

```dart
final authApi = AuthApi();
await authApi.register({
  'email': email,
  'password': password,
  'full_name': fullName,
  'shop_name': shopName, // if multi-tenant
});
```

### Forgot Password Flow

```dart
// Request OTP
await AuthApi.forgotPassword(email, phone);

// Verify OTP
final resetToken = await AuthApi.verifyOtp(email, otp);

// Reset password
await AuthApi.resetPassword(email, resetToken, newPassword);
```

### PIN Code

```dart
// Set PIN (only if enabled in config)
await apiClient.post('auth/me/pin', {
  'current_password': currentPassword,
  'new_pin': newPin,
});
```

### Logout

```dart
// Logout current session
await auth.logout();

// Revoke all sessions
await auth.revokeAllSessions();
```

## State Management

```dart
// Watch auth state
final authState = ref.watch(authProvider);

if (authState.isLoggedIn) {
  print('User: ${authState.name}');
  print('Role: ${authState.role}');
  print('Shop ID: ${await Session.getShopId()}');
}
```

## Session Management

```dart
// Get current user
final user = await Session.getUser();

// Get access token
final token = await Session.getToken();

// Get shop ID from JWT
final shopId = await Session.getShopId();

// Check if logged in
final isLoggedIn = await Session.isLoggedIn();
```

## UI Components

### LoginScreen

Generic login screen with email/password fields.

### RegisterScreen

Registration screen with optional shop_name field (if multi-tenant).

### ForgotPasswordFlow

OTP-based password reset flow with 3 screens:
- ForgotEmailView: Enter email + phone
- ForgotOtpView: Enter OTP
- ForgotResetView: Enter new password

### BiometricUnlockView

Biometric authentication screen (if enabled).

## API Integration

All API calls go through `AuthApi` class:

```dart
class AuthApi {
  static Future<Map<String, dynamic>> login(String email, String password);
  static Future<void> register(Map<String, dynamic> payload);
  static Future<void> forgotPassword(String email, String phone);
  static Future<String> verifyOtp(String email, String otp);
  static Future<void> resetPassword(String email, String resetToken, String newPassword);
  static Future<void> logout();
  static Future<void> revokeAllSessions();
  static Future<Map<String, dynamic>?> restoreSession();
  static Future<Map<String, dynamic>> refreshProfile();
}
```

## Customization

### Custom Roles

```dart
final customConfig = AuthConfig(
  roles: ['SUPER_ADMIN', 'ADMIN', 'USER'],
  defaultRole: 'USER',
);
```

### Disable Features

```dart
final minimalConfig = AuthConfig(
  enablePinCode: false,
  enableBiometric: false,
  enableMultiTenant: false,
);
```

## Testing

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:auth_boilerplate/features/auth/config/auth_config.dart';

void main() {
  testWidgets('Auth flow test', (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authConfigProvider.overrideWithValue(
            const AuthConfig(enableMultiTenant: false),
          ),
        ],
        child: MyApp(),
      ),
    );
    // ...
  });
}
```

## Migration from Current Project

1. Copy files from `lib/features/auth/` to boilerplate
2. Copy `lib/core/session.dart` to boilerplate
3. Update imports to use `auth_boilerplate` package
4. Configure AuthConfig in main.dart
5. Remove hardcoded role references
6. Test all auth flows
