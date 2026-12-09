import type { Metadata } from 'next';
import Image from 'next/image';
import { ArrowRight, Check, ChevronDown, CreditCard, PackageCheck, ShieldCheck, Truck } from 'lucide-react';
import { DhlPickupPromo } from '@/components/dhl-pickup-promo';
import { KlarnaPromo } from '@/components/klarna-promo';
import { ProductionPromo } from '@/components/production-promo';
import { PaymentLogos } from '@/components/payment-logos';
import { SeoProductConfigurator } from '@/components/seo-product-configurator';
import { formatPrice, PRODUCTS, SHIPPING_CENTS } from '@/config/products';
import { SEO_PRODUCTS, type SeoProduct } from '@/config/seo-products';
import { getCheckoutPricing } from '@/lib/checkout-pricing';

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

const benefits = [
  { icon: ShieldCheck, title: 'Für die Zulassungsstelle', detail: 'Geprägte Schilder nach DIN 74069' },
  { icon: Truck, title: 'DHL holt dreimal täglich ab', detail: 'Morgens, mittags und nachmittags an Werktagen' },
  { icon: CreditCard, title: 'Mit Klarna bezahlen', detail: 'Im Checkout als Zahlungsart auswählen' },
];

const orderSteps = [
  { title: 'Kombination eingeben', detail: 'Übernimm Ortskürzel, Buchstaben und Zahlen aus deiner Reservierung oder Zuteilung.' },
  { title: 'Vorschau und Preis prüfen', detail: 'Wähle ein oder zwei Schilder sowie Standard- oder Carbon-Optik. Du siehst den Gesamtpreis inklusive Versand.' },
  { title: 'Prägen und liefern lassen', detail: 'Wir prägen und verpacken deine Schilder direkt nach deiner Bestellung. Sobald DHL dein Paket übernommen hat, kannst du den Versandstatus verfolgen.' },
];

const ctaClass = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 font-bold !text-white hover:bg-blue-800';

export default async function GoogleAdsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const isElectric = params.typ === 'elektro';
  const product = isElectric ? electricProduct : standardProduct;
  const title = isElectric ? 'E-Kennzeichen online bestellen' : 'Autokennzeichen online bestellen';
  const shipping = formatPrice(SHIPPING_CENTS / 100);
  const variants = [
    { type: 'auto', label: 'Autokennzeichen', product: standardProduct, active: !isElectric },
    { type: 'elektro', label: 'E-Kennzeichen', product: electricProduct, active: isElectric },
  ] as const;
  const faqs = [
    { question: 'Welche Kombination muss ich eingeben?', answer: isElectric
      ? 'Verwende deine reservierte oder zugeteilte Kombination. Gib nur Ortskürzel, Buchstaben und Zahlen ein. Das E erscheint automatisch am Ende.'
      : 'Verwende die Kombination aus deiner Reservierung oder Zuteilung. Die Reservierung selbst erledigst du bei deiner Zulassungsstelle.' },
    { question: 'Wie schnell werden meine Schilder geprägt?', answer: 'Innerhalb von 10 Minuten nach deiner Bestellung prägen und verpacken wir deine Kennzeichen für die nächste DHL-Abholung.' },
    { question: 'Wann holt DHL meine Bestellung ab?', answer: 'DHL holt an Werktagen morgens, mittags und nachmittags ab. Nach der Übergabe kannst du den Versandstatus über die Sendungsverfolgung prüfen.' },
    { question: 'Kann ich mit Klarna bezahlen?', answer: 'Ja. Wähle im Checkout Klarna aus. Dort siehst du die verfügbaren Zahlungsoptionen für deine Bestellung.' },
    { question: 'Wann kommen meine Schilder an?', answer: 'Die Lieferung innerhalb Deutschlands dauert 1–4 Werktage nach Bestellung und erfolgreicher Zahlung. Sobald das Paket unterwegs ist, bekommst du die Sendungsverfolgung per E-Mail.' },
    { question: 'Kann ich ein einzelnes Schild bestellen?', answer: 'Ja. Im Konfigurator wählst du ein oder zwei Schilder mit derselben Kombination sowie die gewünschte Oberfläche.' },
    { question: 'Wo bekomme ich die amtlichen Plaketten?', answer: 'Die amtlichen Plaketten erhältst du bei der Zulassungsstelle. Die Schilder kommen geprägt und bereit für die Siegelung zu dir.' },
  ];

  return (
    <main className="bg-white text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-2 sm:px-8">
          <div className="h-12 w-41 overflow-hidden sm:h-14 sm:w-50">
            <Image src="/kennzeichen-lieferung-logo.png" alt="kennzeichen-lieferung.de" width={2172} height={724} preload className="-translate-y-1.5 sm:-translate-y-2" />
          </div>
          <a href="#konfigurator" className="text-sm font-bold !text-blue-800 hover:underline">Jetzt konfigurieren</a>
        </div>
      </header>

      <section className="bg-linear-to-br from-blue-50 via-white to-slate-100">
        <div className="mx-auto grid max-w-7xl items-start gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-14">
          <div className="min-w-0">
            <nav aria-label="Kennzeichenart" className="mb-5 flex flex-wrap gap-2">
              {variants.map(({ type, label, active }) => (
                <a key={type} href={variantHref(params, type)} aria-current={active ? 'page' : undefined}
                  className={`rounded-lg border px-3 py-2 text-sm font-bold ${active
                    ? 'border-blue-700 bg-blue-700 !text-white'
                    : 'border-slate-300 bg-white hover:border-blue-700'}`}>
                  {label}
                </a>
              ))}
            </nav>
            <h1 className="mb-4 text-4xl leading-[1.06] font-extrabold tracking-tight sm:text-5xl lg:text-6xl">{title}</h1>
            <p className="max-w-xl text-base text-slate-700 sm:text-lg">
              {isElectric
                ? 'Dein geprägtes Schild mit E-Zusatz. Gib deine Kombination ein, prüfe die Vorschau und lass es dir per DHL nach Hause liefern.'
                : 'Deine Kombination auf geprägten Schildern nach DIN 74069. Online konfigurieren und bequem per DHL nach Hause liefern lassen.'}
            </p>
            <p className="mt-5 mb-0 text-3xl font-extrabold">Ab {formatPrice(PRODUCTS[product.type].prices[1])}</p>
            <p className="mt-1 mb-5 text-sm text-slate-600">Inkl. MwSt. · zzgl. {shipping} Versand pro Bestellung</p>
            <a href="#konfigurator" className={ctaClass}>Kennzeichen konfigurieren <ArrowRight size={19} aria-hidden="true" /></a>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-700">
              <span className="inline-flex items-center gap-1"><Check size={16} aria-hidden="true" /> Live-Vorschau</span>
              <span className="inline-flex items-center gap-1"><Check size={16} aria-hidden="true" /> In 10 Minuten versandfertig</span>
              <span className="inline-flex items-center gap-1"><Check size={16} aria-hidden="true" /> DHL-Abholung 3× werktags</span>
            </div>
            <Image src={product.image} alt={product.imageAlt} width={1536} height={1024} sizes="(max-width: 1023px) 90vw, 48vw" className="mt-7 hidden aspect-[2/1] w-full rounded-xl object-cover lg:block" />
          </div>
          <div className="min-w-0">
            <SeoProductConfigurator key={product.type} product={product} />
            <PaymentLogos />
          </div>
        </div>
      </section>

      <section aria-label="Vorteile bei deiner Bestellung" className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 sm:grid-cols-3 sm:px-8">
          {benefits.map(({ icon: Icon, title, detail }) => (
            <div key={title} className="flex items-start gap-3">
              <Icon size={24} className="mt-0.5 shrink-0 text-blue-300" aria-hidden="true" />
              <div><h2 className="mb-1 font-bold">{title}</h2><p className="mb-0 text-sm text-slate-300">{detail}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="schildarten" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-18">
        <h2 id="schildarten" className="mb-6 text-3xl font-extrabold tracking-tight sm:text-4xl">Welches Kennzeichen brauchst du?</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {variants.map(({ type, label, product, active }) => {
            const pricing = getCheckoutPricing(product.type, product.color, product.quantity, undefined);
            return (
              <article key={type} className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <h3 className="mb-2 text-2xl font-extrabold">{label}</h3>
                <p className="mb-4 text-slate-700">{type === 'auto' ? 'Klassische, einzeilige Schilder mit deiner Kombination.' : 'Einzeilige Schilder für deine zugeteilte Kombination mit E am Ende.'}</p>
                {pricing && <p className="mb-4 text-sm text-slate-700"><strong className="text-xl text-slate-950">{formatPrice(pricing.totalCents / 100)}</strong> für {product.quantity === 1 ? '1 Schild' : '2 Schilder'} in Standardausführung · inkl. MwSt. und Versand</p>}
                <a href={active ? '#konfigurator' : `${variantHref(params, type)}#konfigurator`} className="inline-flex items-center gap-2 font-bold !text-blue-800 hover:underline">
                  {label} konfigurieren <ArrowRight size={17} aria-hidden="true" />
                </a>
              </article>
            );
          })}
        </div>
      </section>

      <ProductionPromo />
      <DhlPickupPromo />
      <KlarnaPromo />

      <section aria-labelledby="lieferung" className="bg-slate-100">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-12 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-18">
          <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <Image src="/references/kennzeichen-kundenfoto-naechster-tag.jpg" alt="Geliefertes Autokennzeichen auf der Versandverpackung" width={1080} height={1920} sizes="(max-width: 1023px) 90vw, 48vw" className="aspect-[4/3] w-full object-contain bg-slate-200" />
            <figcaption className="px-4 py-2 text-sm text-slate-600">Foto einer Kundenbestellung</figcaption>
          </figure>
          <div>
            <PackageCheck size={32} className="mb-3 text-blue-700" aria-hidden="true" />
            <h2 id="lieferung" className="mb-5 text-3xl font-extrabold tracking-tight sm:text-4xl">So kommen deine Schilder zu dir</h2>
            <ol className="grid gap-4">
              {orderSteps.map(({ title, detail }, index) => (
                <li key={title} className="flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-100 font-bold text-blue-900">{index + 1}</span>
                  <div><h3 className="mb-1 font-bold">{title}</h3><p className="mb-0 text-sm text-slate-700">{detail}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section aria-labelledby="fragen" className="mx-auto max-w-3xl px-5 py-12 sm:px-8 lg:py-18">
        <h2 id="fragen" className="mb-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Fragen vor deiner Bestellung</h2>
        {faqs.map(({ question, answer }) => (
          <details key={question} className="group border-b border-slate-200 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">{question}<ChevronDown size={18} className="shrink-0 group-open:rotate-180" aria-hidden="true" /></summary>
            <p className="mt-3 mb-0 text-slate-700">{answer}</p>
          </details>
        ))}
        <div className="mt-8 rounded-2xl bg-blue-50 p-6 sm:flex sm:items-center sm:justify-between sm:gap-5">
          <h2 className="mb-3 text-xl font-extrabold sm:mb-0">Deine Kombination liegt bereit?</h2>
          <a href="#konfigurator" className={ctaClass}>Jetzt konfigurieren <ArrowRight size={19} aria-hidden="true" /></a>
        </div>
      </section>
    </main>
  );
}
