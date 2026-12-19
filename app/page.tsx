import type { Metadata } from 'next';
import { OnlineOrderPage } from './kennzeichen-online-bestellen24/online-order-page';
import { absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Kennzeichen online bestellen | Kennzeichen-Lieferung',
  description: 'Kennzeichen für Auto, E-Auto, Motorrad und weitere Fahrzeuge online bestellen. Passende Ausführung wählen und Gesamtpreis vor der Zahlung prüfen.',
  alternates: { canonical: absoluteUrl('/') },
};

export default function Home() {
  return <OnlineOrderPage source="home" showKlarnaPromo showProductionPromo showDhlPickupPromo />;
}
