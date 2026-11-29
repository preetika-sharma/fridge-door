import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { supabase } from './supabase';
import { webUrl } from './web-url';

WebBrowser.maybeCompleteAuthSession();

// Web: https://<host>[/base]/auth-callback · Expo Go: exp://<mac-name>.local:8081/--/auth-callback · builds: fridgedoor://auth-callback
// Supabase rejects return addresses with a raw IP host, so Expo Go must reach the Mac by name (see README).
export function authRedirectUrl() {
  if (Platform.OS === 'web') return webUrl('/auth-callback');
  return makeRedirectUri({ path: 'auth-callback' });
}

export async function sendMagicLink(email: string) {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: authRedirectUrl() },
  });
  if (error) throw error;
}

export async function signInWithGoogle() {
  const redirectTo = authRedirectUrl();

  if (Platform.OS === 'web') {
    // Full-page redirect; the session is picked up on return.
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) throw error;
    return;
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === 'success') await createSessionFromUrl(result.url);
}

function parseUrlParams(url: string) {
  const params: Record<string, string> = {};
  const parts = [url.split('?')[1]?.split('#')[0], url.split('#')[1]];
  for (const part of parts) {
    if (!part) continue;
    for (const pair of part.split('&')) {
      const [k, v = ''] = pair.split('=');
      if (k) params[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
    }
  }
  return params;
}

/** Turns a sign-in redirect URL (magic link or OAuth) into a session. Returns true if one was created. */
export async function createSessionFromUrl(url: string) {
  const params = parseUrlParams(url);
  if (params.error_description || params.error) {
    throw new Error(params.error_description || params.error);
  }
  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) throw error;
    return true;
  }
  if (params.access_token && params.refresh_token) {
    const { error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (error) throw error;
    return true;
  }
  return false;
}
