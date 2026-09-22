import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../../core/theme/colors';
import { spacing } from '../../../core/theme/spacing';
import { useNotifications } from '../hooks/useNotifications';
import NotificationFilterBar from './ui/NotificationFilterBar';
import NotificationList from './ui/NotificationList';

export interface NotificationsPanelProps {
  /** Navigation is the caller's responsibility — nối vào React Navigation ở bước 7. */
  onNavigate: (route: { name: string; params?: Record<string, unknown> }) => void;
}

export default function NotificationsPanel({ onNavigate }: NotificationsPanelProps) {
  const state = useNotifications();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Thông báo</Text>
          <Text style={styles.subtitle}>{state.counts.unread} thông báo chưa đọc</Text>
        </View>
        {state.counts.unread > 0 && (
          <Pressable onPress={state.markAllRead}>
            <Text style={styles.markAllText}>Đọc tất cả</Text>
          </Pressable>
        )}
      </View>

      {state.error && state.filtered.length > 0 && (
        <Text style={styles.inlineError}>{state.error}</Text>
      )}

      <NotificationFilterBar active={state.filter} counts={state.counts} onChange={state.setFilter} />
      <NotificationList
        items={state.filtered}
        loading={state.loading}
        error={state.error}
        onRead={state.markRead}
        onNavigate={onNavigate}
        onDelete={state.remove}
        onRetry={state.reload}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md + 4,
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: spacing.xs / 2,
    fontSize: 13,
    color: colors.textSecondary,
  },
  markAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  inlineError: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    fontSize: 13,
    color: colors.error,
  },
});
