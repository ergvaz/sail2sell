import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'accent' | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

const variantMap: Record<BadgeVariant, { bg: string; text: string }> = {
  success: { bg: Colors.successBg, text: Colors.success },
  danger: { bg: Colors.dangerBg, text: Colors.danger },
  warning: { bg: Colors.warningBg, text: Colors.warning },
  info: { bg: Colors.infoBg, text: Colors.info },
  accent: { bg: Colors.accentGlow, text: Colors.accentLight },
  neutral: { bg: Colors.bgElevated, text: Colors.textSecondary },
};

export function Badge({ label, variant = 'neutral' }: BadgeProps) {
  const colors = variantMap[variant];
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: Radius.full,
    paddingVertical: 3,
    paddingHorizontal: Spacing.sm,
    alignSelf: 'flex-start',
  },
  text: { ...Typography.micro, fontWeight: '600' },
});
