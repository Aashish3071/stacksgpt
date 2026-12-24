/** The builder's own host (app.stacksgpt.com), where pages have no /studio prefix. Edge-safe: used by the middleware too. */
const APP_URL = process.env.NEXT_PUBLIC_APP_URL;
export const APP_HOST = APP_URL ? new URL(APP_URL).host : null;

export function isAppHost(host: string): boolean {
  return host === APP_HOST || host.startsWith("app.");
}

/**
 * A /studio address as the app host serves it: "/studio/sites/x" is
 * "/sites/x" there. Linking to the /studio form also works, but the
 * middleware then answers with a redirect, so every click costs a second
 * round trip to the server.
 */
export function appPath(path: string, onAppHost: boolean): string {
  if (!onAppHost || !/^\/studio(?=[/?#]|$)/.test(path)) return path;
  const rest = path.slice("/studio".length);
  return rest.startsWith("/") ? rest : `/${rest}`;
}
