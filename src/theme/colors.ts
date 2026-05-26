export const lightColors = {
  primary: '#E91E8C',
  primaryLight: '#F8B4D9',
  primaryDark: '#C2185B',
  background: '#F9F5FF', // Soft lavender white
  surface: '#FFFFFF',
  surfaceVariant: '#F3F4F6', // Neutral light grey for inputs
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  error: '#EF4444',
  success: '#10B981',
  warning: '#F59E0B',
  online: '#10B981',
  white: '#FFFFFF',
  black: '#000000',
};

export const darkColors = {
  primary: '#E91E8C', // Keep consistent pink
  primaryLight: '#F8B4D9',
  primaryDark: '#C2185B',
  background: '#1A1625', // Deep dark purple/grey from mockup
  surface: '#242031',    // Slightly lighter for cards
  surfaceVariant: '#2D293B', // For inputs in dark mode
  text: '#FFFFFF',
  textSecondary: '#9CA3AF',
  border: '#374151',
  error: '#EF4444',
  success: '#34D399',
  warning: '#FBBF24',
  online: '#34D399',
  white: '#FFFFFF',
  black: '#000000',
};

export type ColorScheme = typeof lightColors;
