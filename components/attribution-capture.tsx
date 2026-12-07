'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { captureAttribution } from '@/lib/attribution';
import { CONSENT_CHANGED_EVENT, CONSENT_STORAGE_KEY } from '@/lib/cookie-consent';

/** Stores UTM parameters of the landing page so the checkout can report where the visitor came from. */
export function AttributionCapture() {
  const pathname = usePathname();
  useEffect(() => captureAttribution(), [pathname]);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => { if (event.key === CONSENT_STORAGE_KEY || event.key === null) captureAttribution(); };
    window.addEventListener(CONSENT_CHANGED_EVENT, captureAttribution);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CONSENT_CHANGED_EVENT, captureAttribution);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return null;
}
