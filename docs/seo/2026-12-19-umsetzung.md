# SEO-Umsetzung Kennzeichen-Lieferung – 19.12.2026

## Ergebnis und Prioritäten

1. Express: hoher Kaufbezug; 439 Impressionen und 3 Klicks im gelieferten Zeitraum. Die drei genannten Suchanfragen lagen näher an Seite 1 als der URL-Durchschnitt. Das ist keine Umsatzmessung.
2. E-Ratgeber: der Hauptlink und ein Link nach dem Formatabschnitt führen nun zum passenden E-Produkt. Die Produktkonfiguration setzt `electric`, schwarz, zwei Stück voraus; die konkrete Interaktion wurde nicht im Browser getestet.
3. Carbon: Vergleichstabelle und direkter Link zum Carbon-Produkt. Ein freigegebenes Paar vergleichbarer Produktnahaufnahmen wurde nicht bestätigt; erforderlich sind scharfe, freigegebene Nahaufnahmen beider echten Bauarten im gleichen Ausschnitt und Licht, eindeutig beschriftet.

## Umsetzung

- `/autokennzeichen-express-lieferung`: Title und Beschreibung aktualisiert, DHL Standard statt irreführender Expressdienst-Annahme klargestellt, Prägung, Versand und Zustellung getrennt. Unbestätigte 10-Minuten- und Drei-Abholungen-Zusagen auf dieser Seite entfernt. Konfigurator und Checkout unverändert. Format 520 × 110 mm aus der bestehenden Produktkonfiguration; Preis und Stückzahl weiter dynamisch.
- `/ratgeber/kennzeichen-online-bestellen`: Abschnitt zu kurzem Termin mit echtem Link zur Express-Seite, ohne Zustellgarantie. Reservierung und Zulassung bleiben eigenständige Schritte.
- `/blog/e-kennzeichen-nachtraeglich`: Haupt-CTA vorher Standardbestellung, jetzt E-Produkt; zusätzlicher Textlink nach Formatprüfung.
- `/blog/carbon-3d-kennzeichen-unterschied`: Titel geändert; Tabelle und Produktlink ergänzt. Maße und Material für die angebotene Variante aus Shopdaten; Maße der anderen Bauart anbieterspezifisch.

## Technik und Grenzen

Die Live-Sitemap hatte 135 URLs, keine Duplikate und keine URLs mit /checkout, /zahlung oder /danke. Es wurde keine Sitemap-Änderung vorgenommen, da die bearbeiteten URLs bereits vorhanden sind. Die Startseite und die 12 im Folgenden aufgeführten Seiten gaben HTTP 200 zurück und hatten einen zur jeweiligen Seite passenden Canonical: /kennzeichen-bestellen, /autokennzeichen-express-lieferung, /ratgeber/kennzeichen-online-bestellen, /e-kennzeichen, /blog/e-kennzeichen-nachtraeglich, /carbon-kennzeichen, /blog/carbon-3d-kennzeichen-unterschied, /motorradkennzeichen-bestellen, /anhaengerkennzeichen, /fahrradtraeger-kennzeichen, /h-kennzeichen, /saisonkennzeichen. Die Live-Seiten zeigen vor Veröffentlichung noch den alten Stand. Kein vollständiger robots-/noindex- oder interner Linkcrawl durchgeführt.

Die Garantiebedingungen auf der Live-Seite nennen eine Frist von 1–4 Werktagen; sie beginnt am Tag nach Bestellung und erfolgreicher Zahlung. Die freiwillige Garantie erstattet bei Erfüllung ihrer Bedingungen den bei uns gezahlten Kaufpreis der betroffenen Schilder, nicht die Kosten des Ersatzkaufs. Die 10-Minuten-/Drei-Abholungen-Angaben kommen weiterhin auf anderen Seiten und in E-Mails vor und bedürfen der Bestätigung durch den Druckpartner. Der Checkout bezeichnet den Versand im Code als DHL Standardversand. Es wurde keine Checkout-Logik geändert.

Produktdaten und Preisberechnung nur anhand des Codes geprüft; mobile Bedienung, Warenkorb, Rücksprung, strukturierte Daten und reale Variantenverfügbarkeit nicht abschließend getestet. Sitemap-Register ist eine technische Inventarliste, keine Aussage zum Indexstatus. Nicht gelieferte Suchdaten sind ausdrücklich markiert. Der vollständige GSC-Export und Suchanfrage-URL-Überschneidungen wurden nicht geprüft. Die Zuordnung bezahlter Bestellungen zur Express-Einstiegsseite bleibt ungeklärt; weder Checkoutstart noch Produktbesuch belegen Umsatz.

## Tests

157 bestehende Tests bestanden; Produktions-Build einschließlich TypeScript und statischer Generierung bestanden. Projektweite Lint-Prüfung meldet bestehende Fehler unter anderem in UI-Komponenten und lib/shop-journey.ts. Kein echter Kauf, keine Zahlung, keine Testmail, kein Indexierungsantrag und kein Live-Deployment wurden ausgelöst.

## Messplan

Rund zwei Wochen nach Veröffentlichung die technischen URLs, Canonicals und den Indexstatus kontrollieren. Nach 28 abgeschlossenen Tagen dieselben URL-Suchanfrage-Paare und den vergleichbaren Vorzeitraum aus der Search Console betrachten, insbesondere die drei Express-Anfragen aus dem Auftrag. Organische Einstiege, Checkoutstarts und bestätigte bezahlte Bestellungen getrennt auswerten. Zuordnung nur bei tatsächlich vorhandenen und zulässig erhobenen Daten vornehmen; andernfalls unbekannt. Kleine Stichproben erlauben keine Umsatz- oder Rankinggarantie.
