import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { colors } from '../../../../core/theme/colors';
import { spacing } from '../../../../core/theme/spacing';
import type { NotificationCategory } from '../../types';

interface Props {
  active: NotificationCategory;
  counts: Record<NotificationCategory, number>;
  onChange: (filter: NotificationCategory) => void;
}

const filters: Array<{ id: NotificationCategory; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unread', label: 'Chưa đọc' },
  { id: 'activity', label: 'Tương tác' },
  { id: 'messages', label: 'Tin nhắn' },
  { id: 'system', label: 'Hệ thống' },
];

export default function NotificationFilterBar({ active, counts, onChange }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} accessibilityLabel="Lọc thông báo">
      {filters.map(({ id, label }) => {
        const isActive = active === id;
        return (
          <Pressable key={id} onPress={() => onChange(id)} accessibilityState={{ selected: isActive }} style={[styles.tab, isActive && styles.tabActive]}>
            <Text style={[styles.label, isActive && styles.labelActive]}>{label} ({counts[id]})</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexGrow: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    paddingHorizontal: spacing.md,
  },
  tab: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm + 4,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.primary,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  labelActive: {
    color: colors.primary,
  },
});
