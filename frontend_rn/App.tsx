import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './src/app/navigation/RootNavigator';
import { I18nProvider } from './src/core/i18n/I18nProvider';
import AuthRefreshProvider from './src/core/providers/AuthRefreshProvider';
import { ThemeProvider, useTheme } from './src/core/providers/ThemeProvider';
import NotificationRuntime from './src/features/notifications/components/NotificationRuntime';

function Root() {
  const { theme } = useTheme();
  return (
    <>
      <NotificationRuntime />
      <RootNavigator />
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <ThemeProvider>
          <AuthRefreshProvider>
            <Root />
          </AuthRefreshProvider>
        </ThemeProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
