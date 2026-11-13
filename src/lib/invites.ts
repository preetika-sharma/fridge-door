import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

export const PENDING_INVITE_KEY = 'fridge-door:pending-invite';

/** Link that opens the join screen for a code, on whichever platform made it. */
export function inviteLink(code: string) {
  const webUrl = process.env.EXPO_PUBLIC_WEB_URL;
  if (Platform.OS === 'web') return `${window.location.origin}/join/${code}`;
  if (webUrl) return `${webUrl.replace(/\/$/, '')}/join/${code}`;
  return Linking.createURL(`/join/${code}`);
}

export function normalizeCode(raw: string) {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}
