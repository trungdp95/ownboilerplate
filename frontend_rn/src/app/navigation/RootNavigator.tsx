import { DarkTheme, DefaultTheme, NavigationContainer, Theme as NavTheme } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import { getToken, onAuthCleared } from '../../core/utils/auth';
import { useTheme } from '../../core/providers/ThemeProvider';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';

function navTheme(theme: ReturnType<typeof useTheme>['theme']): NavTheme {
  const base = theme.mode === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.textPrimary,
      border: theme.colors.border,
    },
  };
}

export default function RootNavigator() {
  const { theme } = useTheme();
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    getToken().then((token) => setAuthed(!!token));
    return onAuthCleared(() => setAuthed(false));
  }, []);

  if (authed === null) return null; // cold-start check in flight — keep the splash screen up

  return (
    <NavigationContainer theme={navTheme(theme)}>
      {authed ? (
        <MainNavigator />
      ) : (
        <AuthNavigator onAuthenticated={() => setAuthed(true)} />
      )}
    </NavigationContainer>
  );
}
