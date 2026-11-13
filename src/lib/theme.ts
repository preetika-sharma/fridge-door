import { useColorScheme } from 'react-native';

const light = {
  bg: '#FFFFFF',
  surface: '#F5F5F6',
  text: '#0A0A0B',
  textMuted: '#6B6B72',
  textSubtle: '#A1A1A8',
  border: '#E9E9EC',
  primary: '#0A0A0B',
  primaryText: '#FFFFFF',
  accent: '#2563EB',
  danger: '#DC2626',
  success: '#16A34A',
  warning: '#D97706',
};

const dark: typeof light = {
  bg: '#0A0A0B',
  surface: '#17171A',
  text: '#F5F5F6',
  textMuted: '#9C9CA3',
  textSubtle: '#66666D',
  border: '#24242A',
  primary: '#F5F5F6',
  primaryText: '#0A0A0B',
  accent: '#60A5FA',
  danger: '#F87171',
  success: '#4ADE80',
  warning: '#FBBF24',
};

export type Theme = typeof light & { scheme: 'light' | 'dark' };

/** Personal member colors, matching the palette in the database trigger. */
export const MEMBER_COLORS = ['#5B8DEF', '#F2994A', '#27AE60', '#EB5757', '#9B51E0', '#2D9CDB', '#F2C94C', '#E86FB0'];

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 40 };
export const radius = { sm: 8, md: 12, lg: 14, pill: 999 };

export function useTheme(): Theme {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { ...(scheme === 'dark' ? dark : light), scheme };
}
