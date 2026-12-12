export const lightColors = {
  // Warm terracotta / clay primary — grounded, calm, human
  primary: '#C86D51',
  primaryLight: '#F3DDD5',
  primaryDark: '#A65239',

  // Soft linen canvas & tactile surfaces
  background: '#F5F2EC',
  surface: '#FFFFFF',
  surfaceVariant: '#ECE7DF',

  // Liquid Glass tokens
  glassBg: 'rgba(255, 255, 255, 0.72)',
  glassSheenStart: 'rgba(255, 255, 255, 0.78)',
  glassSheenEnd: 'rgba(255, 255, 255, 0.36)',
  glassBorder: 'rgba(255, 255, 255, 0.85)',
  glassInnerBorder: 'rgba(28, 25, 23, 0.06)',
  ambientGlowPrimary: 'rgba(200, 109, 81, 0.14)',
  ambientGlowSecondary: 'rgba(110, 143, 122, 0.14)',

  // Warm ink typography
  text: '#1C1917',
  textSecondary: '#78716C',
  border: 'rgba(28, 25, 23, 0.08)',

  // Muted organic accents
  sage: '#5E826B',
  slate: '#5D6F8E',
  amber: '#C78B45',
  error: '#C94A4A',
  success: '#5E826B',
  warning: '#C78B45',
  online: '#5E826B',
  white: '#FFFFFF',
  black: '#1C1917',
};

export const darkColors = {
  primary: '#DF876B',
  primaryLight: 'rgba(223, 135, 107, 0.18)',
  primaryDark: '#B86248',

  // Warm espresso twilight
  background: '#141210',
  surface: '#1E1B18',
  surfaceVariant: '#292521',

  // Dark Liquid Glass tokens
  glassBg: 'rgba(34, 30, 27, 0.76)',
  glassSheenStart: 'rgba(255, 255, 255, 0.12)',
  glassSheenEnd: 'rgba(255, 255, 255, 0.03)',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  glassInnerBorder: 'rgba(255, 255, 255, 0.07)',
  ambientGlowPrimary: 'rgba(223, 135, 107, 0.16)',
  ambientGlowSecondary: 'rgba(116, 154, 131, 0.14)',

  text: '#F5F2ED',
  textSecondary: '#A8A29E',
  border: 'rgba(255, 255, 255, 0.09)',

  sage: '#7AA389',
  slate: '#8395B8',
  amber: '#DFA45D',
  error: '#E06C6C',
  success: '#7AA389',
  warning: '#DFA45D',
  online: '#7AA389',
  white: '#FFFFFF',
  black: '#000000',
};

export type ColorScheme = typeof lightColors;
