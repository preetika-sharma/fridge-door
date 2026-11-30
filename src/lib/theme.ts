import { useColorScheme } from 'react-native';

/** Small set of meaningful colors: due dates, list dots, aisles, icons. */
const paletteLight = {
  red: '#D1453B',
  orange: '#EB8909',
  yellow: '#D4A20A',
  green: '#058527',
  teal: '#158FAD',
  blue: '#246FE0',
  purple: '#8E44C4',
  pink: '#D45AA0',
};
const paletteDark: typeof paletteLight = {
  red: '#F0675D',
  orange: '#F5A243',
  yellow: '#E8C14A',
  green: '#3FB25F',
  teal: '#4CB5D1',
  blue: '#5B95F0',
  purple: '#B57FE0',
  pink: '#E585BC',
};
export type PaletteColor = keyof typeof paletteLight;

const light = {
  bg: '#FFFFFF',
  surface: '#F6F6F7',
  text: '#202020',
  textMuted: '#666670',
  textSubtle: '#A1A1A8',
  border: '#EBEBEE',
  /** The one brand accent: buttons, check-offs, selected pills, active tab. */
  primary: '#E4572E',
  primaryText: '#FFFFFF',
  accent: '#E4572E',
  danger: paletteLight.red,
  success: paletteLight.green,
  warning: paletteLight.orange,
};

const dark: typeof light = {
  bg: '#121214',
  surface: '#1C1C1F',
  text: '#F2F2F3',
  textMuted: '#A0A0A7',
  textSubtle: '#68686F',
  border: '#2A2A2F',
  primary: '#EE6A43',
  primaryText: '#FFFFFF',
  accent: '#EE6A43',
  danger: paletteDark.red,
  success: paletteDark.green,
  warning: paletteDark.orange,
};

export type Theme = typeof light & { palette: typeof paletteLight; scheme: 'light' | 'dark' };

/** Personal member colors, matching the palette in the database trigger. */
export const MEMBER_COLORS = ['#5B8DEF', '#F2994A', '#27AE60', '#EB5757', '#9B51E0', '#2D9CDB', '#F2C94C', '#E86FB0'];

/** Priority flag colors (null = no flag). */
export function priorityColor(t: Theme, priority: 'urgent' | 'high' | 'medium' | 'low' | null) {
  if (!priority) return null;
  return { urgent: t.palette.red, high: t.palette.orange, medium: t.palette.blue, low: t.textMuted }[priority];
}

/** Lists get a color by position, so each list keeps a recognisable dot. */
const LIST_COLORS: PaletteColor[] = ['blue', 'green', 'orange', 'purple', 'teal', 'pink', 'yellow', 'red'];
export function listColor(t: Theme, index: number) {
  return t.palette[LIST_COLORS[Math.max(index, 0) % LIST_COLORS.length]];
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 40 };
export const radius = { sm: 8, md: 12, lg: 14, pill: 999 };

export function useTheme(): Theme {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return scheme === 'dark' ? { ...dark, palette: paletteDark, scheme } : { ...light, palette: paletteLight, scheme };
}
