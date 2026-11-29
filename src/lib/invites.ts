import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import { webUrl } from './web-url';

export const PENDING_INVITE_KEY = 'fridge-door:pending-invite';

/** Link that opens the join screen for a code. From the iPhone app it points at the hosted web app when one is set. */
export function inviteLink(code: string) {
  const hosted = process.env.EXPO_PUBLIC_WEB_URL;
  if (Platform.OS === 'web') return webUrl(`/join/${code}`);
  if (hosted) return `${hosted.replace(/\/$/, '')}/join/${code}`;
  return Linking.createURL(`/join/${code}`);
}

export function normalizeCode(raw: string) {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}
