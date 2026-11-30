// Nishan Design Tokens — Nishan 3.0 Premium System
// Atmospheric lavender, pastel lime, peach gradients · Warm ivory · Ink-black actions
// Reference: Nishan 3.0 UI specification

export const Colors = {
  // ── Core Backgrounds ──────────────────────────────────────────
  appBackground: '#F8F6F1',       // Warm Ivory — primary app surface
  cardSurface: '#FDFCF9',         // Near-white card
  documentTray: '#EAE6DC',
  secondarySurface: '#EAE8E2',
  confirmationBar: '#E3E7F1',
  white: '#FFFFFF',

  // ── Gradient Palette ──────────────────────────────────────────
  lavender: '#D5CBF8',            // Atmospheric lavender — branding, headers
  lavenderLight: '#EDE9FF',
  pastelLime: '#E4EBC1',          // Pastel lime — accent chips, success tints
  peach: '#F9DDC5',               // Peach — warm accent, onboarding
  peachLight: '#FDF0E8',

  // ── Text & Ink ────────────────────────────────────────────────
  primaryInk: '#11131B',          // Near-black ink — primary text, actions
  navyInk: '#0F1A36',             // Deep navy — was primaryInk in 2.0
  secondaryText: '#4A5568',
  mutedText: '#737887',

  // ── Branding Accent ───────────────────────────────────────────
  amber: '#D99B00',               // Evidence amber — ONLY for document highlights
  amberTint: '#FBF0D5',
  amberLight: '#F5E9C0',

  // ── Borders ───────────────────────────────────────────────────
  structuralBorder: '#C5CCD9',
  softBorder: '#E8E5DF',

  // ── States ────────────────────────────────────────────────────
  refusalRed: '#B43E2F',
  refusalRedLight: '#F9E8E6',
  successGreen: '#487659',
  successGreenLight: '#D8F3DC',

  // ── Floating Nav ──────────────────────────────────────────────
  floatingNav: '#11131B',         // Floating nav capsule background
  floatingNavActive: '#FFFFFF',   // Active tab pill background
  floatingNavInactive: '#737887', // Inactive tab icon/label
  floatingNavActiveLabel: '#11131B', // Active tab label

  // ── Overlay & Mask ────────────────────────────────────────────
  spotlightMask: 'rgba(15, 26, 54, 0.42)',
  overlayScrim: 'rgba(17, 19, 27, 0.60)',

  // ── Utility ───────────────────────────────────────────────────
  transparent: 'transparent',
} as const;

export const Typography = {
  // Font families — system fallback with Indian script support
  fontHeading: 'System',
  fontPrimary: 'System',
  fontNumeric: 'System',
  fontMono: 'System',
  fontSystemFallback: 'System',

  // Sizes (minimum 16px body — accessibility spec)
  sizeXS: 11,
  sizeSM: 13,
  sizeMD: 16,
  sizeLG: 18,
  sizeXL: 22,
  size2XL: 28,
  size3XL: 36,
  size4XL: 44,

  // Weights
  weightLight: '300' as const,
  weightRegular: '400' as const,
  weightMedium: '500' as const,
  weightSemibold: '600' as const,
  weightBold: '700' as const,
  weightExtraBold: '800' as const,

  // Line heights
  lineHeightTight: 1.15,
  lineHeightNormal: 1.5,
  lineHeightRelaxed: 1.75,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 48,
} as const;

export const BorderRadius = {
  none: 0,
  xs: 2,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  round: 9999,
} as const;

export const Sizing = {
  touchTarget: 48,
  iconSM: 18,
  iconMD: 22,
  iconLG: 26,
  iconXL: 32,
  micButton: 52,
  waveformWidth: 148,
  tagBadge: 24,
  borderThin: 1,
  borderMedium: 2,
  headerHeight: 56,
  floatingNavHeight: 64,
  floatingNavBottom: 20,
  // Backward compat
  tabBarHeight: 56,
} as const;

export const Shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  subtle: {
    shadowColor: '#11131B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  card: {
    shadowColor: '#11131B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  floatingNav: {
    shadowColor: '#11131B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    elevation: 16,
  },
} as const;

export const ZIndex = {
  base: 0,
  card: 10,
  overlay: 50,
  confirmationBar: 100,
  voiceBar: 110,
  floatingNav: 150,
  modal: 200,
  toast: 300,
} as const;

export const Theme = {
  colors: Colors,
  typography: Typography,
  spacing: Spacing,
  borderRadius: BorderRadius,
  sizing: Sizing,
  shadows: Shadows,
  zIndex: ZIndex,
} as const;

export type ThemeColors = keyof typeof Colors;
export type ThemeSpacing = keyof typeof Spacing;
