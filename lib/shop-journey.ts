import { CONSENT_STORAGE_KEY, parseConsentRecord } from './cookie-consent';

const KEY = 'kl_shop_journey';
const SESSION_KEY = 'kl_shop_journey_session';
const TTL = 30 * 24 * 60 * 60 * 1000;
const MAX_STEPS = 50;
let capturedDocument = false;
type Touch = { source: string; medium: string; campaign: string; referrer: string; path: string; at: number };
type Step = { path: string; at: number };
export type ShopJourney = { first: Touch; last: Touch; steps: Step[]; device: string; startedAt: number; endedAt: number };

function safeText(value: unknown, limit = 100): string {
  return typeof value === 'string' ? value.replace(/[^\p{L}\p{N} ._+\-]/gu, '').trim().slice(0, limit) : '';
}

function safePath(value: unknown): string {
  if (typeof value !== 'string' || value.length > 180 || !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?\/?$/i.test(value)) return '';
  if (/^\/(?:admin|konto|api)(?:\/|$)/i.test(value)) return '';
  return value;
}

function safeHost(value: unknown): string {
  return typeof value === 'string' && /^[a-z0-9.-]{1,150}$/i.test(value) ? value.toLowerCase() : '';
}

function timestamp(value: unknown, now: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= now - TTL && value <= now + 60_000;
}

function cleanTouch(value: unknown, now: number): Touch | null {
  if (!value || typeof value !== 'object') return null;
  const t = value as Partial<Touch>;
  const path = safePath(t.path);
  if (!path || !timestamp(t.at, now)) return null;
  return { source: safeText(t.source) || 'Unbekannt', medium: safeText(t.medium), campaign: safeText(t.campaign), referrer: safeHost(t.referrer), path, at: t.at };
}

/** Also validates the untrusted payload server-side and bounds its size. */
export function sanitizeJourney(value: unknown, now = Date.now()): ShopJourney | null {
  if (typeof value === 'string') {
    if (value.length > 25_000) return null;
    try { value = JSON.parse(value); } catch { return null; }
  }
  if (!value || typeof value !== 'object') return null;
  const j = value as Partial<ShopJourney>;
  const first = cleanTouch(j.first, now), last = cleanTouch(j.last, now);
  if (!first || !last || !timestamp(j.startedAt, now) || !timestamp(j.endedAt, now) || !Array.isArray(j.steps)) return null;
  const steps = j.steps.slice(-MAX_STEPS).flatMap((step): Step[] => {
    if (!step || typeof step !== 'object') return [];
    const path = safePath(step.path);
    return path && timestamp(step.at, now) ? [{ path, at: step.at }] : [];
  }).sort((a, b) => a.at - b.at);
  return { first, last, steps, device: ['Smartphone', 'Tablet', 'Desktop'].includes(j.device ?? '') ? j.device! : 'Unbekannt', startedAt: j.startedAt, endedAt: j.endedAt };
}

export function classifySource(referrer: string, params: URLSearchParams) {
  const host = referrer.replace(/^www\./, '');
  const explicit = safeText(params.get('utm_source'));
  const medium = safeText(params.get('utm_medium'));
  const name = explicit || host;
  if (params.has('gclid') || params.has('gbraid') || params.has('wbraid')) return { source: explicit || 'Google Ads', medium: medium || 'cpc' };
  if (/^(chatgpt(?:\.com)?|chat\.openai\.com|openai)$/i.test(name)) return { source: 'ChatGPT', medium: medium || 'Referral' };
  if (/^(?:l\.|m\.)?facebook\.com$/i.test(host) || /^(facebook|fb|meta)$/i.test(explicit) || (!name && params.has('fbclid'))) return { source: 'Facebook / Meta', medium: medium || 'Referral' };
  if (/^(?:l\.)?instagram\.com$/i.test(host) || /^instagram$/i.test(explicit)) return { source: 'Instagram', medium: medium || 'Referral' };
  if (/^(google(?:\.[a-z.]+)?)$/i.test(name)) return { source: 'Google', medium: medium || 'Organic Search' };
  if (/^(bing(?:\.com)?|duckduckgo(?:\.com)?|search\.yahoo\.com)$/i.test(name)) return { source: name, medium: medium || 'Organic Search' };
  if (explicit) return { source: explicit, medium: medium || 'Kampagne' };
  if (host) return { source: host, medium: medium || 'Referral' };
  return { source: 'Direkt / unbekannt', medium: medium || 'Nicht übermittelt' };
}

function clearJourney() {
  capturedDocument = false;
  window.localStorage.removeItem(KEY);
  window.sessionStorage.removeItem(SESSION_KEY);
  window.sessionStorage.removeItem('kl_attribution');
}

function consented() {
  return parseConsentRecord(window.localStorage.getItem(CONSENT_STORAGE_KEY))?.optional.shopJourney === true;
}

/** Called on navigation and consent changes; no tracking storage without opt-in. */
export function captureJourney(stepPath?: string): ShopJourney | null {
  try {
    if (!consented()) { clearJourney(); return null; }
    const path = safePath(stepPath ?? window.location.pathname);
    if (!path) return null;
    const now = Date.now();
    const previous = sanitizeJourney(window.localStorage.getItem(KEY), now);
    const session = window.sessionStorage.getItem(SESSION_KEY);
    const newSession = !session || now - Number(session) > 30 * 60 * 1000;
    const params = new URLSearchParams(window.location.search);
    let referrer = '';
    try {
      const ref = new URL(document.referrer);
      if (!capturedDocument && ref.hostname !== window.location.hostname && !/(^|\.)stripe\.com$/.test(ref.hostname)) referrer = ref.hostname;
    } catch { /* No referrer supplied. */ }
    const touch: Touch = { ...classifySource(referrer, params), campaign: safeText(params.get('utm_campaign')), referrer: safeHost(referrer), path: safePath(window.location.pathname) || path, at: now };
    const journey: ShopJourney = previous ?? { first: touch, last: touch, steps: [], startedAt: now, endedAt: now, device: /iPad|Tablet/i.test(navigator.userAgent) ? 'Tablet' : /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'Smartphone' : 'Desktop' };
    if (newSession || !previous || referrer) {
      journey.last = touch;
      journey.startedAt = now;
    } else if (params.has('utm_source') || params.has('gclid') || params.has('gbraid') || params.has('wbraid')) {
      if (journey.last.path !== path || journey.last.source !== touch.source || journey.last.campaign !== touch.campaign) journey.last = touch;
    }
    if (journey.steps.at(-1)?.path !== path || newSession || referrer) journey.steps.push({ path, at: now });
    journey.steps = journey.steps.slice(-MAX_STEPS);
    journey.endedAt = now;
    window.sessionStorage.setItem(SESSION_KEY, String(now));
    window.localStorage.setItem(KEY, JSON.stringify(journey));
    capturedDocument = true;
    return journey;
  } catch { return null; }
}

export function readJourney() { return captureJourney(); }
