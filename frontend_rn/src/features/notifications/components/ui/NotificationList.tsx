import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import Button from '../../../../shared/components/Button';
import { colors } from '../../../../core/theme/colors';
import { spacing } from '../../../../core/theme/spacing';
import NotificationItem from './NotificationItem';
import type { AppNotification } from '../../types';

interface Props {
  items: AppNotification[];
  loading: boolean;
  error: string | null;
  onRead: (id: string) => void;
  onNavigate: (route: { name: string; params?: Record<string, unknown> }) => void;
  onDelete: (id: string) => void;
  onRetry: () => void;
}

export default function NotificationList({ items, loading, error, onRead, onNavigate, onDelete, onRetry }: Props) {
  if (loading) return <View style={styles.center}><Text style={styles.mutedText}>Đang tải thông báo…</Text></View>;

  if (error && items.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <Button variant="outline" onPress={onRetry} style={styles.retryBtn}>Thử lại</Button>
      </View>
    );
  }

  if (items.length === 0) return <View style={styles.center}><Text style={styles.mutedText}>Không có thông báo trong nhóm này.</Text></View>;

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <NotificationItem
          notification={item}
          onDelete={onDelete}
          onPress={(notification, route) => {
            onRead(notification.id);
            if (route) onNavigate(route);
          }}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  mutedText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  errorText: {
    fontSize: 13,
    color: colors.error,
  },
  retryBtn: {
    marginTop: spacing.sm,
  },
});
