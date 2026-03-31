export const Colors = {
  // Background layers
  bg: '#0A0A0F',
  bgCard: '#13131A',
  bgElevated: '#1C1C26',
  bgInput: '#1C1C26',

  // Accent
  accent: '#6C63FF',
  accentLight: '#8B84FF',
  accentDark: '#4D44CC',
  accentGlow: 'rgba(108, 99, 255, 0.2)',

  // Status colors
  success: '#00D4A0',
  successBg: 'rgba(0, 212, 160, 0.12)',
  warning: '#FFB547',
  warningBg: 'rgba(255, 181, 71, 0.12)',
  danger: '#FF5470',
  dangerBg: 'rgba(255, 84, 112, 0.12)',
  info: '#38BDF8',
  infoBg: 'rgba(56, 189, 248, 0.12)',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#8888A8',
  textMuted: '#4A4A6A',
  textInverse: '#0A0A0F',

  // Borders
  border: '#1E1E2E',
  borderLight: '#2A2A3E',

  // D2D house status colors
  houseKnocked: '#FFB547',
  houseContacted: '#38BDF8',
  houseSold: '#00D4A0',
  houseNotHome: '#FF5470',
  houseCallback: '#A78BFA',

  // Gradients (used as array in LinearGradient)
  gradientAccent: ['#6C63FF', '#A78BFA'] as const,
  gradientSuccess: ['#00D4A0', '#38BDF8'] as const,
  gradientDanger: ['#FF5470', '#FF8C42'] as const,
  gradientCard: ['#13131A', '#1C1C26'] as const,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const Typography = {
  h1: { fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.5 },
  h2: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 20, fontWeight: '600' as const },
  h4: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodySmall: { fontSize: 13, fontWeight: '400' as const },
  label: { fontSize: 12, fontWeight: '500' as const, letterSpacing: 0.5 },
  micro: { fontSize: 11, fontWeight: '500' as const },
};
