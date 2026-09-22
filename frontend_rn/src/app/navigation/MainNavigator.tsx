import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import NotificationsPanel from '../../features/notifications/components/NotificationsPanel';
import { useTheme } from '../../core/providers/ThemeProvider';
import type { MainTabParamList, RootRoute } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

/** Placeholder — the boilerplate ships no "home" feature yet; the real app replaces this screen. */
function HomeScreen() {
  const { theme } = useTheme();
  return (
    <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
      <Text style={[theme.textStyles.titleLarge, { color: theme.colors.textPrimary }]}>Home</Text>
      <Text style={[theme.textStyles.bodyMedium, { color: theme.colors.textSecondary }]}>
        Placeholder — thay bằng feature thật của app.
      </Text>
    </View>
  );
}

interface MainNavigatorProps {
  /** Any screen not owned by MainTabParamList yet (deep links from notifications) — no-op until built. */
  onUnhandledRoute?: (route: RootRoute) => void;
}

export default function MainNavigator({ onUnhandledRoute }: MainNavigatorProps) {
  const { theme } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Notifications">
        {() => <NotificationsPanel onNavigate={(route) => onUnhandledRoute?.(route)} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
});
