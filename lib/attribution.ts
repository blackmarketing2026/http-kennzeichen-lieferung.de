import { captureJourney, readJourney } from './shop-journey';

/** Campaign parameters we forward from the landing page URL to the checkout notification. */
export const CAMPAIGN_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
  'fbclid',
] as const;

const ATTRIBUTION_KEYS = [...CAMPAIGN_KEYS, 'referrer', 'landing_page'] as const;
const MAX_VALUE_LENGTH = 200;

export type Attribution = Partial<
  Record<(typeof ATTRIBUTION_KEYS)[number], string>
>;

/** Keeps only known keys with non-empty string values; anything else from the client is dropped. */
export function sanitizeAttribution(value: unknown): Attribution {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const input = value as Record<string, unknown>;
  const result: Attribution = {};
  for (const key of ATTRIBUTION_KEYS) {
    const raw = input[key];
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim().slice(0, MAX_VALUE_LENGTH);
    if (trimmed) result[key] = trimmed;
  }
  return result;
}

/** Captures the current page only after shop analytics consent. */
export function captureAttribution() {
  captureJourney();
}

export function readAttribution(): Attribution {
  const touch = readJourney()?.last;
  return touch ? { utm_source: touch.source, utm_medium: touch.medium, utm_campaign: touch.campaign, referrer: touch.referrer, landing_page: touch.path } : {};
}
