/**
 * The web app may be served under a sub-path (GitHub Pages serves it at /fridge-door).
 * EXPO_PUBLIC_BASE_URL is set at build time and also feeds Expo Router's baseUrl (app.config.js).
 */
export const BASE_PATH = (process.env.EXPO_PUBLIC_BASE_URL ?? '').replace(/\/$/, '');

/** Absolute URL for an app path on the current web host, e.g. webUrl('/join/ABC234'). */
export function webUrl(path: string) {
  return `${window.location.origin}${BASE_PATH}${path}`;
}
