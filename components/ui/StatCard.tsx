import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  accent?: string;
}

export function StatCard({ label, value, subtext, icon, accent = Colors.accent }: StatCardProps) {
  return (
    <View style={styles.card}>
      {icon && (
        <View style={[styles.iconBox, { backgroundColor: accent + '22' }]}>{icon}</View>
      )}
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      {subtext && <Text style={styles.subtext}>{subtext}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  value: { ...Typography.h2, color: Colors.textPrimary },
  label: { ...Typography.label, color: Colors.textSecondary, textTransform: 'uppercase' },
  subtext: { ...Typography.micro, color: Colors.textMuted },
});
