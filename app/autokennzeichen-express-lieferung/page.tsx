import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, PackageCheck, ShieldCheck } from 'lucide-react';
import { ExpressConfigurator } from './express-configurator';
import { DELIVERY_PROMISE_TEXT } from '@/lib/delivery-promise';
import { absoluteUrl, breadcrumbJsonLd, safeJsonLd } from '@/lib/seo';
import { formatPrice, PRODUCTS, SHIPPING_CENTS } from '@/config/products';
import styles from './page.module.css';

const path = '/autokennzeichen-express-lieferung';

export const metadata: Metadata = {
  title: 'Autokennzeichen Express-Lieferung: Preis und Versand',
  description: `Autokennzeichen online bestellen: Bearbeitung, DHL-Standardversand und Liefergarantie. Lieferfrist und Gesamtpreis vor dem Kauf prüfen. Ab ${formatPrice(PRODUCTS.standard.prices[1])} zzgl. ${formatPrice(SHIPPING_CENTS / 100)} Versand.`,
  alternates: { canonical: absoluteUrl(path) },
};

export default function ExpressPage() {
  const crumbs = [{ name: 'Startseite', href: '/' }, { name: 'Autokennzeichen Expresslieferung', href: path }];
  return <main className={styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd(crumbs)) }} />
    <header className={styles.header}><Link href="/" className={styles.logo}>kennzeichen<span>-lieferung.de</span></Link><nav aria-label="Navigation"><Link href="/kennzeichen-bestellen">Autokennzeichen</Link><Link href="/liefergarantie">Liefergarantie</Link></nav><a href="#konfigurator" className={styles.headerCta}>Jetzt bestellen <ArrowRight size={17} /></a></header>
    <div className={styles.breadcrumb}><Link href="/">Startseite</Link><span>/</span> Autokennzeichen Expresslieferung</div>
    <section className={styles.hero}>
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}>Autoschilder schnell bestellen</p>
        <h1>Autokennzeichen mit <em>Expresslieferung</em> bestellen</h1>
        <p className={styles.lead}>Diese Seite bündelt Informationen zur Bearbeitung und Lieferung deiner Bestellung. Der Versand erfolgt mit DHL Standardversand, nicht mit DHL Express. Du bestellst einzeilige Autokennzeichen im Format 520 × 110 mm. Anzahl und Gesamtpreis einschließlich Versand siehst du direkt im Konfigurator.</p>
        <p className={styles.shippingNote}><strong>Prägung:</strong> Nach Bestellung und erfolgreicher Zahlung werden deine Schilder zur Fertigung vorbereitet.<br /><strong>Versand:</strong> Der Versand erfolgt mit DHL Standardversand; die Übergabe richtet sich nach der nächsten verfügbaren Abholung.<br /><strong>Zustellung:</strong> {DELIVERY_PROMISE_TEXT} Die Frist beginnt am Tag nach Bestellung und Zahlung. Werktage sind Montag bis Freitag, außer gesetzliche Feiertage. Der Transport durch DHL kann die Zustellung beeinflussen; ein bestimmter Zustelltag wird nicht zugesagt.</p>
      </div>
      <ExpressConfigurator />
    </section>
    <section className={styles.process}><div className={styles.container}><p className={styles.eyebrow}>Schnelle Abwicklung</p><h2>So kommen deine Nummernschilder auf den Weg</h2><div className={styles.cards}><article><span>01</span><h3>Kombination eingeben</h3><p>Gib deine zugeteilte oder reservierte Kombination ein und prüfe die Vorschau. Die Reservierung selbst erfolgt bei deiner Zulassungsstelle.</p></article><article><span>02</span><h3>Direkt prägen</h3><p>Nach Bestellung und erfolgreicher Zahlung werden deine Autokennzeichen geprägt, verpackt und für den Versand vorbereitet.</p></article><article><span>03</span><h3>DHL übernimmt</h3><p>Die Sendung wird für den DHL Standardversand vorbereitet. Sobald sie erfasst wurde, kannst du den Versand über die Sendungsverfolgung prüfen.</p></article></div></div></section>
    <section className={styles.guarantee}><div className={styles.container}><ShieldCheck size={38} /><div><p className={styles.eyebrow}>Mit Liefergarantie</p><h2>Für deinen Zulassungstermin gut abgesichert</h2><p>Wird die bei deiner Bestellung zugesagte Lieferfrist überschritten und musst du deshalb vor Ort Ersatzkennzeichen kaufen, erstatten wir unter den Bedingungen unserer Liefergarantie den bei uns gezahlten Kaufpreis für die betroffenen Schilder.</p><Link href="/liefergarantie">Bedingungen der Liefergarantie ansehen <ArrowRight size={17} /></Link></div></div></section>
    <section className={styles.faq}><div className={styles.container}><p className={styles.eyebrow}>Häufige Fragen</p><h2>Autoschilder und Expresslieferung</h2><details><summary>Wann sind meine Autokennzeichen versandfertig?</summary><p>Nach Bestellung und erfolgreicher Zahlung werden deine Kennzeichenschilder für die Fertigung vorbereitet.</p></details><details><summary>Werden die Autoschilder noch am selben Tag geliefert?</summary><p>Eine Zustellung am selben Tag ist nicht zugesagt. Für Lieferungen innerhalb Deutschlands gilt die bei der Bestellung zugesagte Frist von 1–4 Werktagen nach Bestellung und erfolgreicher Zahlung.</p></details><details><summary>Gilt die Liefergarantie auch für Autokennzeichen?</summary><p>Ja. Die freiwillige Liefergarantie gilt nach ihren Bedingungen auch für betroffene Autokennzeichen. Die Voraussetzungen und den Antrag findest du auf der <Link href="/liefergarantie">Seite zur Liefergarantie</Link>.</p></details><details><summary>Sind die amtlichen Plaketten enthalten?</summary><p>Nein. Die Plaketten erhältst du bei der Zulassungsstelle; sie sind nicht Teil der Schilderbestellung.</p></details><a className={styles.bottomCta} href="#konfigurator"><PackageCheck size={19} /> Autoschilder jetzt konfigurieren <ArrowRight size={18} /></a></div></section>
  </main>;
}
