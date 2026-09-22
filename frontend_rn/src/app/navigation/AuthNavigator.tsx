import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import ForgotPasswordForm from '../../features/auth/components/ForgotPasswordForm';
import LoginForm from '../../features/auth/components/LoginForm';
import RegisterForm from '../../features/auth/components/RegisterForm';
import ResetPasswordForm from '../../features/auth/components/ResetPasswordForm';
import { useTheme } from '../../core/providers/ThemeProvider';
import type { AuthStackParamList } from './types';

const Stack = createNativeStackNavigator<AuthStackParamList>();

interface AuthNavigatorProps {
  /** Called once login/register succeeds — flips RootNavigator over to MainNavigator. */
  onAuthenticated: () => void;
}

function Screen({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export default function AuthNavigator({ onAuthenticated }: AuthNavigatorProps) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login">
        {({ navigation }) => (
          <Screen>
            <LoginForm
              onSuccess={onAuthenticated}
              onForgotPassword={() => navigation.navigate('ForgotPassword')}
              onRegister={() => navigation.navigate('Register')}
            />
          </Screen>
        )}
      </Stack.Screen>
      <Stack.Screen name="Register">
        {() => (
          <Screen>
            <RegisterForm onSuccess={onAuthenticated} />
          </Screen>
        )}
      </Stack.Screen>
      <Stack.Screen name="ForgotPassword">
        {({ navigation }) => (
          <Screen>
            <ForgotPasswordForm
              onSuccess={(email) => navigation.navigate('ResetPassword', { email })}
            />
          </Screen>
        )}
      </Stack.Screen>
      <Stack.Screen name="ResetPassword">
        {({ navigation, route }) => (
          <Screen>
            <ResetPasswordForm
              initialEmail={route.params?.email}
              onSuccess={() => navigation.navigate('Login')}
            />
          </Screen>
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
});
