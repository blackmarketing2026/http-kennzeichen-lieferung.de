import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONSENT_STORAGE_KEY, NO_OPTIONAL_ALLOWED, createConsentRecord } from '@/lib/cookie-consent';
import { captureJourney, classifySource, sanitizeJourney } from '@/lib/shop-journey';

function storage() {
  const entries = new Map<string, string>();
  return { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => { entries.set(key, value); }, removeItem: (key: string) => { entries.delete(key); } };
}

afterEach(() => vi.unstubAllGlobals());

describe('shop journey', () => {
  it('recognizes common traffic sources without recording click IDs', () => {
    expect(classifySource('chatgpt.com', new URLSearchParams())).toEqual({ source: 'ChatGPT', medium: 'Referral' });
    expect(classifySource('www.google.de', new URLSearchParams()).medium).toBe('Organic Search');
    expect(classifySource('', new URLSearchParams('gclid=secret')).source).toBe('Google Ads');
    expect(classifySource('', new URLSearchParams()).source).toBe('Direkt / unbekannt');
  });

  it('tracks only after consent, preserves order, strips query strings and clears on revocation', () => {
    const localStorage = storage(), sessionStorage = storage();
    const location = { pathname: '/ratgeber', hostname: 'shop.example.com', search: '?utm_source=chatgpt.com' };
    vi.stubGlobal('window', { localStorage, sessionStorage, location });
    vi.stubGlobal('document', { referrer: 'https://chatgpt.com/private?token=secret' });
    vi.stubGlobal('navigator', { userAgent: 'Mobile' });
    expect(captureJourney()).toBeNull();
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(createConsentRecord({ ...NO_OPTIONAL_ALLOWED, shopJourney: true })));
    expect(captureJourney()?.first.source).toBe('ChatGPT');
    location.pathname = '/checkout'; location.search = '?plate=SECRET';
    const journey = captureJourney();
    expect(journey?.steps.map(s => s.path)).toEqual(['/ratgeber', '/checkout']);
    expect(JSON.stringify(journey)).not.toContain('SECRET');
    expect(JSON.stringify(journey)).not.toContain('token');
    expect(captureJourney()?.steps).toHaveLength(2);
    expect(sanitizeJourney({ ...journey, steps: [{ path: '/konto/private', at: Date.now() }] })?.steps).toEqual([]);
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(createConsentRecord(NO_OPTIONAL_ALLOWED)));
    expect(captureJourney()).toBeNull();
    expect(localStorage.getItem('kl_shop_journey')).toBeNull();
  });
});
