import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../../../core/theme/colors';
import { radius, spacing } from '../../../../core/theme/spacing';
import { definitionFor, notificationRoute } from '../../config';
import type { AppNotification } from '../../types';

interface Props {
  notification: AppNotification;
  onPress: (notification: AppNotification, route?: { name: string; params?: Record<string, unknown> }) => void;
  onDelete: (id: string) => void;
}

function relativeTime(value: string): string {
  const elapsed = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(elapsed) || elapsed < 0) return new Date(value).toLocaleString('vi-VN');
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return new Date(value).toLocaleDateString('vi-VN');
}

export default function NotificationItem({ notification, onPress, onDelete }: Props) {
  const definition = definitionFor(notification.type);
  const route = notificationRoute(notification);
  const isUnread = !notification.readAt;

  return (
    <View style={[styles.container, isUnread && styles.containerUnread]}>
      <Pressable style={styles.body} onPress={() => onPress(notification, route)}>
        <View style={styles.avatar}>
          {notification.actor.avatarUrl ? (
            <Image source={{ uri: notification.actor.avatarUrl }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarFallback}>{(notification.actor.name ?? definition.label).slice(0, 1).toUpperCase()}</Text>
          )}
        </View>
        <View style={styles.content}>
          <Text style={[styles.text, isUnread && styles.textUnread]}>
            {notification.actor.name ? `${notification.actor.name}: ` : ''}{notification.content || definition.label}
          </Text>
          <Text style={styles.meta}>{definition.label} · {relativeTime(notification.createdAt)}</Text>
        </View>
        {isUnread && <View style={styles.dot} accessibilityLabel="Chưa đọc" />}
      </Pressable>
      <Pressable onPress={() => onDelete(notification.id)} style={styles.deleteBtn} accessibilityLabel="Xóa thông báo">
        <Text style={styles.deleteText}>Xóa</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
  },
  containerUnread: {
    backgroundColor: colors.bgBlue,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.xl,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    fontWeight: '700',
    color: colors.textSecondary,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  text: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  textUnread: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  meta: {
    marginTop: spacing.xs / 2,
    fontSize: 12,
    color: colors.textHint,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
    marginTop: spacing.xs,
  },
  deleteBtn: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs / 2,
  },
  deleteText: {
    fontSize: 12,
    color: colors.textHint,
  },
});
