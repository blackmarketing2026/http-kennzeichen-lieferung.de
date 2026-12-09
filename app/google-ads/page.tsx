import type { Metadata } from 'next';
import Image from 'next/image';
import { Check, PackageCheck, Truck } from 'lucide-react';
import { SeoProductConfigurator } from '@/components/seo-product-configurator';
import { formatPrice, PRODUCTS, SHIPPING_CENTS } from '@/config/products';
import { SEO_PRODUCTS, type SeoProduct } from '@/config/seo-products';
import styles from '../[productSlug]/product-page.module.css';

export const metadata: Metadata = {
  title: 'Auto- und E-Kennzeichen online bestellen',
  description: 'Geprägte Auto- und E-Kennzeichen online konfigurieren und per DHL liefern lassen.',
  robots: { index: false, follow: true },
};

const electricProduct = SEO_PRODUCTS['e-kennzeichen'];
const standardProduct: SeoProduct = {
  ...electricProduct,
  slug: 'kennzeichen-bestellen',
  type: 'standard',
  quantity: 1,
  selectionTitle: 'Autokennzeichen',
  selection: 'Wähle ein oder zwei Schilder mit deiner Kombination.',
};

type SearchParams = Record<string, string | string[] | undefined>;

function variantHref(searchParams: SearchParams, type: 'auto' | 'elektro') {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === 'typ' || value === undefined) continue;
    for (const entry of Array.isArray(value) ? value : [value]) {
      params.append(key, entry);
    }
  }
  params.set('typ', type);
  return `?${params.toString()}`;
}

export default async function GoogleAdsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const isElectric = params.typ === 'elektro';
  const product = isElectric ? electricProduct : standardProduct;
  const title = isElectric ? 'E-Kennzeichen online bestellen' : 'Autokennzeichen online bestellen';

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.logo}>
          <Image
            src="/kennzeichen-lieferung-logo.png"
            alt="kennzeichen-lieferung.de"
            width={2172}
            height={724}
            preload
          />
        </div>
      </header>

      <div className={styles.hero}>
        <div className={styles.intro}>
          <h1>{title}</h1>
          <p>
            {isElectric
              ? 'Gib deine zugeteilte oder reservierte Kombination ein. Der E-Zusatz wird automatisch ergänzt.'
              : 'Gib deine zugeteilte oder reservierte Kombination ein. Wir prägen deine Schilder und liefern sie zu dir.'}
          </p>
          <div className={styles.price}>
            <strong>Ab {formatPrice(PRODUCTS[product.type].prices[1])}</strong>
            <span>Inkl. MwSt. · zzgl. {formatPrice(SHIPPING_CENTS / 100)} Versand pro Bestellung</span>
          </div>
          <nav aria-label="Kennzeichenart" className="mb-6 flex flex-wrap gap-2">
            {([
              { type: 'auto', label: 'Autokennzeichen', active: !isElectric },
              { type: 'elektro', label: 'E-Kennzeichen', active: isElectric },
            ] as const).map(({ type, label, active }) => (
              <a
                key={type}
                href={variantHref(params, type)}
                aria-current={active ? 'page' : undefined}
                className={`rounded-lg border px-4 py-2 text-sm font-bold ${active
                  ? 'border-teal-800 bg-teal-800 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-teal-800'}`}
              >
                {label}
              </a>
            ))}
          </nav>
          <ul>
            <li><Check size={17} aria-hidden="true" /> Schilder nach DIN 74069</li>
            <li><Truck size={17} aria-hidden="true" /> DHL-Versand mit Sendungsverfolgung</li>
            <li><PackageCheck size={17} aria-hidden="true" /> Live-Vorschau und Gesamtpreis vor dem Bezahlen</li>
          </ul>
        </div>
        <SeoProductConfigurator key={product.type} product={product} />
      </div>
    </main>
  );
}
