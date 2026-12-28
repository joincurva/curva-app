const PRODUCTION_ORIGIN = 'https://joincurva.com';
const PREVIEW_ORIGIN = /^https:\/\/curva-[a-z0-9]{9}-curva3\.vercel\.app$/;
export type RuntimeExtra = { apiUrl?: string; environment?: string; pushDeliveryEnabled?: boolean; qaReadOnly?: boolean };
export function resolveRuntimeConfig(extra?: RuntimeExtra) {
  if (extra?.environment === 'production' && extra.apiUrl === PRODUCTION_ORIGIN && extra.qaReadOnly !== true) {
    return { apiUrl: PRODUCTION_ORIGIN, environment: 'production' as const, pushDeliveryEnabled: extra.pushDeliveryEnabled === true, qaReadOnly: false };
  }
  if (extra?.environment === 'qa' && extra.apiUrl && PREVIEW_ORIGIN.test(extra.apiUrl) && extra.qaReadOnly === true && extra.pushDeliveryEnabled === false) {
    return { apiUrl: extra.apiUrl, environment: 'qa' as const, pushDeliveryEnabled: false, qaReadOnly: true };
  }
  // Never silently route an unconfigured development or QA build to live fans.
  throw new Error('Curva build configuration is missing or invalid. Rebuild with the intended profile.');
}
export function assertQARequestAllowed(readOnly: boolean, init: RequestInit, token?: string) {
  if (!readOnly) return;
  const method = (init.method || 'GET').toUpperCase();
  if (!['GET', 'HEAD'].includes(method) || token || new Headers(init.headers).has('authorization') || init.body != null) {
    throw new Error('This QA build is read-only. Test account sign-in and changes require an isolated authenticated QA environment.');
  }
}
