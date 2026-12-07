'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { preconnect } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  LoaderCircle,
  LockKeyhole,
} from 'lucide-react';
import { ADDONS, ADDON_IDS, isAddonAvailable, type AddonId } from '@/config/addons';
import { PurchaseTracker } from '@/components/purchase-tracker';
import { ShippingNotice } from '@/components/shipping-notice';
import { CookieSettingsButton } from '@/components/cookie-notice';
import { EvbPartnerBlock } from '@/components/evb-partner-block';
import { GERMAN_STATES, HOLIDAY_REGIONS, type GermanState } from '@/lib/delivery-promise';
import { LicensePlate } from '@/components/license-plate';
import {
  BIKE_RACK_PLATE_PRICE,
  CARBON_SURCHARGE,
  formatPrice,
  getPackagePrice,
  getMotorcyclePackage,
  MOTORCYCLE_PACKAGES,
  isAgriculturePlate,
  PARKING_PLATE_PRICE,
  plateColorLabel,
  PRODUCTS,
  SHIPPING_CENTS,
  type PlateColor,
  type PlateType,
} from '@/config/products';
import type { CheckoutExtras, CheckoutPricing } from '@/lib/checkout-pricing';
import { type OfferProfile } from '@/lib/pricing';
import { getCheckoutPricing } from '@/lib/checkout-pricing';
import { readAttribution } from '@/lib/attribution';
import { captureJourney } from '@/lib/shop-journey';
import { trackKennzeichenGtmEvent } from '@/lib/kennzeichen-gtm-events';
import { trackMetaCheckout } from '@/lib/meta-pixel';
import type { PurchaseEvent } from '@/lib/purchase-event';
import styles from './checkout-extras.module.css';
import { DinCertificationLink } from '@/components/din-certification-link';
import { formatSeasonMonth } from '@/lib/season-period';

type CheckoutSelection = {
  plate: string;
  plateType: PlateType;
  plateColor: PlateColor;
  quantity: 1 | 2 | 3;
  parkingPlate?: boolean;
  bikeRackPlate?: boolean;
  seasonStartMonth?: number;
  seasonEndMonth?: number;
};
type ActiveSelection = Omit<CheckoutSelection, 'quantity'> & {
  quantity: number;
};
type PaymentIntentResponse = {
  error?: string;
  clientSecret?: string;
  paymentIntentId?: string;
  publishableKey?: string;
  pricing?: CheckoutPricing;
};

type ShippingAddress = {
  name: string;
  phone?: string;
  address: { city: string; country: string; line1: string; line2?: string; postal_code: string; state: GermanState };
};

type AddressDraft = {
  name: string;
  line1: string;
  line2: string;
  postalCode: string;
  city: string;
  phone: string;
};

function PaymentForm({
  selection,
  offer,
  extras,
  pricing,
  getCartId,
  paymentIntentId,
  onApplyPromo,
  onChangeExtra,
  onChangeColor,
  isUpdatingPackage,
  checkoutSyncReady,
  trackKennzeichenFunnel,
  email,
  shippingAddress,
  deliveryState,
  holidayRegion,
  onEditAddress,
}: {
  selection: ActiveSelection;
  offer: OfferProfile;
  extras: CheckoutExtras;
  pricing: CheckoutPricing;
  getCartId: () => string;
  paymentIntentId: string;
  onApplyPromo: (code: string) => Promise<CheckoutPricing>;
  onChangeExtra: (extras: CheckoutExtras) => Promise<CheckoutPricing>;
  onChangeColor: (color: PlateColor) => Promise<CheckoutPricing>;
  isUpdatingPackage: boolean;
  checkoutSyncReady: boolean;
  trackKennzeichenFunnel: boolean;
  email: string;
  shippingAddress: ShippingAddress;
  deliveryState: GermanState;
  holidayRegion: string;
  onEditAddress: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [isPaying, setIsPaying] = useState(false);
  const [message, setMessage] = useState('');
  const [succeeded, setSucceeded] = useState(false);
  const [completedPurchase, setCompletedPurchase] = useState<PurchaseEvent | null>(null);
  const [promoInput, setPromoInput] = useState(pricing.promoCode ?? '');
  const [promoMessage, setPromoMessage] = useState(
    pricing.promoCode === 'NEUEKENNZEICHEN' ? 'Kostenloser Versand aktiviert.' : pricing.promoCode ? 'Rabattcode angewendet.' : '',
  );
  const [promoError, setPromoError] = useState(false);
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [promoReady, setPromoReady] = useState(true);
  const [isUpdatingExtra, setIsUpdatingExtra] = useState(false);
  const changingExtra = useRef(false);

  async function changeSelection(update: () => Promise<CheckoutPricing>) {
    if (!elements || isPaying || isApplyingPromo || isUpdatingPackage || !checkoutSyncReady || changingExtra.current)
      return false;
    changingExtra.current = true;
    setIsUpdatingExtra(true);
    setMessage('');
    try {
      await update();
      const elementUpdate = await elements.fetchUpdates();
      if (elementUpdate.error) throw new Error(elementUpdate.error.message);
      setPromoReady(true);
      return true;
    } catch (error) {
      // A request may have reached Stripe even if its response was lost. Block
      // payment until a subsequent successful update synchronizes the amount.
      setPromoReady(false);
      setMessage(
        error instanceof Error
          ? error.message
          : 'Die Bestellung konnte nicht aktualisiert werden.',
      );
      return false;
    } finally {
      changingExtra.current = false;
      setIsUpdatingExtra(false);
    }
  }

  async function changeAddon(id: AddonId, selected: boolean) {
    return changeSelection(() => onChangeExtra({ ...extras, addOns: selected
      ? [...(extras.addOns ?? []), id]
      : (extras.addOns ?? []).filter((current) => current !== id),
    }));
  }

  async function applyPromo(code: string) {
    if (!elements || isApplyingPromo || isPaying || isUpdatingPackage || !checkoutSyncReady || changingExtra.current)
      return;
    setIsApplyingPromo(true);
    setPromoMessage('');
    setPromoError(false);
    let intentUpdated = false;
    try {
      const updatedPricing = await onApplyPromo(code);
      intentUpdated = true;
      const update = await elements.fetchUpdates();
      if (update.error) throw new Error(update.error.message);
      setPromoInput(updatedPricing.promoCode ?? '');
      setPromoReady(true);
      setPromoMessage(
        updatedPricing.promoCode
          ? updatedPricing.promoCode === 'NEUEKENNZEICHEN' ? 'Kostenloser Versand aktiviert.' : 'Rabattcode angewendet.'
          : 'Rabattcode entfernt.',
      );
    } catch (error) {
      const status =
        error instanceof Error && 'status' in error ? Number(error.status) : 0;
      if (intentUpdated || status !== 400) setPromoReady(false);
      setPromoError(true);
      setPromoMessage(
        error instanceof Error
          ? error.message
          : 'Rabattcode konnte nicht geprüft werden.',
      );
    } finally {
      setIsApplyingPromo(false);
    }
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !stripe ||
      !elements ||
      isPaying ||
      isApplyingPromo ||
      changingExtra.current ||
      !promoReady || isUpdatingPackage || !checkoutSyncReady
    )
      return;
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      setMessage('Bitte gib eine gültige E-Mail-Adresse ein.');
      return;
    }

    if (trackKennzeichenFunnel) {
      trackKennzeichenGtmEvent('kennzeichen_zahlen', {
        currency: 'EUR',
        value: pricing.totalCents / 100,
      });
    }

    setIsPaying(true);
    setMessage('');
    const { error: submitError } = await elements.submit();
    if (submitError) {
      setMessage(submitError.message ?? 'Bitte prüfe deine Angaben.');
      setIsPaying(false);
      return;
    }

    const region = HOLIDAY_REGIONS[deliveryState] ? holidayRegion : 'BASE';
    if (!region) {
      setMessage('Bitte wähle die Feiertagsregion deiner Lieferadresse.');
      setIsPaying(false);
      return;
    }
    try {
      const saved = await fetch('/api/checkout-delivery-region', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cartId: getCartId(), paymentIntentId, deliveryState, region, shopJourney: captureJourney('/checkout/zahlung-gestartet') }),
      });
      if (!saved.ok) throw new Error('Die Lieferregion konnte nicht gespeichert werden. Bitte versuche es erneut.');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Die Lieferregion konnte nicht gespeichert werden.');
      setIsPaying(false);
      return;
    }

    trackMetaCheckout('AddPaymentInfo');
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: {
        return_url: `${window.location.origin}/checkout/zahlung`,
        receipt_email: email,
        payment_method_data: { billing_details: { email } },
        shipping: shippingAddress,
      },
    });

    if (error) {
      setMessage(
        error.message ?? 'Die Zahlung konnte nicht abgeschlossen werden.',
      );
      setIsPaying(false);
      return;
    }

    if (paymentIntent?.status === 'succeeded') {
      setCompletedPurchase({
        transactionId: paymentIntent.id,
        valueCents: paymentIntent.amount,
        currency: paymentIntent.currency,
        shippingCents: pricing.shippingCents,
        itemId: selection.plateType,
        itemName: PRODUCTS[selection.plateType].label,
        quantity: selection.quantity,
      });
      setSucceeded(true);
    } else if (paymentIntent?.status === 'processing') {
      setMessage(
        'Die Zahlung wird verarbeitet. Den endgültigen Status siehst du in Kürze in deiner Bestätigung.',
      );
    } else {
      setMessage(
        'Die Zahlung wurde noch nicht abgeschlossen. Bitte versuche es erneut.',
      );
    }
    setIsPaying(false);
  }

  if (succeeded) {
    return (
      <div className="real-payment-success">
        {completedPurchase && <PurchaseTracker purchase={completedPurchase} />}
        <span>
          <CheckCircle2 />
        </span>
        <p>ZAHLUNG ERFOLGREICH</p>
        <h2>Bestellung eingegangen.</h2>
        <p>
          Deine Zahlung wurde bestätigt. Die Bestellung ist in Stripe mit deiner
          Kennzeichenkombination hinterlegt.
        </p>
        <ShippingNotice />
        <div>
          <span>
            {selection.plate} · {selection.quantity} ×{' '}
            {PRODUCTS[selection.plateType].label}
          </span>
          <strong>{formatPrice(pricing.totalCents / 100)}</strong>
        </div>
        {(extras.addOns ?? []).map((id) => <p key={id}>{ADDONS[id].name} – {formatPrice(ADDONS[id].priceCents / 100)}</p>)}
        {offer === 'herbst' && <EvbPartnerBlock />}
        <Link className="button" href="/">
          Zurück zur Startseite
        </Link>
      </div>
    );
  }

  return (
    <form className="real-payment-form" onSubmit={handleSubmit}>
      <section className="checkout-flow-step">
        <div className="checkout-step-heading">
          <h2>Zahlung</h2>
          <p>Alle Transaktionen sind sicher und verschlüsselt.</p>
        </div>
      <div className="checkout-address-review">
        <div><strong>Lieferadresse</strong><button type="button" onClick={onEditAddress}>Ändern</button></div>
        <p>{shippingAddress.name}<br />{shippingAddress.address.line1}{shippingAddress.address.line2 && <><br />{shippingAddress.address.line2}</>}<br />{shippingAddress.address.postal_code} {shippingAddress.address.city}<br />{email}</p>
      </div>
      <div className="checkout-shipping-method"><span>Lieferung mit DHL</span><strong>{pricing.shippingCents ? formatPrice(pricing.shippingCents / 100) : 'Kostenlos'}</strong></div>
      <div className="stripe-element-group">
        <PaymentElement options={{ layout: 'accordion' }} />
      </div>
      <p className="checkout-account-hint">
        Du bestellst als Gast – kein Konto nötig. Schon Kunde?{' '}
        <Link href="/konto/login">Melde dich an</Link>, um Bestellungen und
        Rechnungen später einzusehen.
      </p>
      <div className="checkout-promo">
        <label htmlFor="checkout-promo-code">Rabattcode</label>
        <div className="checkout-promo-row">
          <input
            id="checkout-promo-code"
            type="text"
            value={promoInput}
            onChange={(event) => setPromoInput(event.target.value)}
            placeholder="Code eingeben"
            autoComplete="off"
            maxLength={64}
          />
          <button
            type="button"
            onClick={() => applyPromo(promoInput)}
            disabled={
              !promoInput.trim() ||
              isApplyingPromo ||
              isPaying ||
              isUpdatingExtra || isUpdatingPackage || !checkoutSyncReady
            }
          >
            {isApplyingPromo ? 'Prüfe …' : 'Einlösen'}
          </button>
        </div>
        {pricing.promoCode && (
          <button
            className="checkout-promo-remove"
            type="button"
            onClick={() => applyPromo('')}
            disabled={isApplyingPromo || isPaying || isUpdatingExtra || isUpdatingPackage || !checkoutSyncReady}
          >
            Rabattcode entfernen
          </button>
        )}
        {promoMessage && (
          <output
            className={
              promoError
                ? 'checkout-promo-message is-error'
                : 'checkout-promo-message'
            }
          >
            {promoMessage}
          </output>
        )}
      </div>
      </section>
      <section className="checkout-flow-step checkout-final-step">
        <div className="checkout-step-heading">
          <h2>Bestellung abschließen</h2>
        </div>
      {message && (
        <p className="checkout-error" role="alert">
          {message}
        </p>
      )}
      <div className="checkout-final-total">
        <span>Gesamtbetrag inkl. DHL-Versand</span>
        <strong className="checkout-live-price" key={pricing.totalCents}>{formatPrice(pricing.totalCents / 100)}</strong>
      </div>
      <section className={styles.optionalExtras} aria-label="Zusatzoptionen">
        <div><strong>Extras zu deiner Bestellung (optional)</strong><p>Wähle Zusatzkennzeichen und Carbon-Optik vor der Zahlung.</p></div>
        {selection.plateType === 'standard' && <label className={styles.addonChoice}>
          <input type="checkbox" checked={extras.parkingPlate} disabled={!stripe || !elements || isUpdatingExtra || isPaying || isApplyingPromo || !checkoutSyncReady}
            onChange={(event) => { void changeSelection(() => onChangeExtra({ ...extras, parkingPlate: event.target.checked })); }} />
          <span>Parkplatz-Kennzeichen (gleiche Kombination) · +{formatPrice(pricing.unitPriceCents / 100)}</span>
        </label>}
        {!['motorcycle', 'agriculture240', 'agriculture255'].includes(selection.plateType) && <label className={styles.addonChoice}>
          <input type="checkbox" checked={extras.bikeRackPlate} disabled={!stripe || !elements || isUpdatingExtra || isPaying || isApplyingPromo || !checkoutSyncReady}
            onChange={(event) => { void changeSelection(() => onChangeExtra({ ...extras, bikeRackPlate: event.target.checked })); }} />
          <span>Fahrradträger-Kennzeichen (gleiche Kombination) · +{formatPrice(selection.plateType === 'standard' ? pricing.unitPriceCents / 100 : BIKE_RACK_PLATE_PRICE + (selection.plateColor === 'carbon' ? CARBON_SURCHARGE : 0))}</span>
        </label>}
        {!isAgriculturePlate(selection.plateType) && <label className={styles.addonChoice}>
          <input type="checkbox" checked={selection.plateColor === 'carbon'} disabled={!stripe || !elements || isUpdatingExtra || isPaying || isApplyingPromo || !checkoutSyncReady}
            onChange={(event) => { void changeSelection(() => onChangeColor(event.target.checked ? 'carbon' : 'black')); }} />
          <span>Carbon-Optik · {selection.plateColor === 'carbon' ? 'ausgewählt' : `+${formatPrice(CARBON_SURCHARGE)} pro Schild`}</span>
        </label>}
        {ADDON_IDS.filter((id) => isAddonAvailable(id, selection.plateType)).map((id) => (
          <label key={id} className={styles.addonChoice}>
            <input type="checkbox" checked={extras.addOns?.includes(id) ?? false}
              disabled={!stripe || !elements || isPaying || isUpdatingExtra || isApplyingPromo || isUpdatingPackage || !checkoutSyncReady}
              onChange={(event) => { void changeAddon(id, event.target.checked); }} />
            <span>{ADDONS[id].name} · +{formatPrice(ADDONS[id].priceCents / 100)}</span>
          </label>
        ))}
      </section>
      <button
        className="stripe-pay-button"
        type="submit"
        disabled={
          !stripe ||
          isPaying ||
          isApplyingPromo ||
          isUpdatingExtra ||
          !promoReady ||
          isUpdatingPackage ||
          !checkoutSyncReady
        }
      >
        {isPaying ? (
          <>
            <LoaderCircle className="spin" /> Zahlung wird verarbeitet
          </>
        ) : (
          <>
            <LockKeyhole /> Bestellung abschließen · {formatPrice(pricing.totalCents / 100)}
          </>
        )}
      </button>
      <p className="stripe-secure">
        <LockKeyhole /> Verschlüsselte Zahlung direkt über Stripe Elements
      </p>
      </section>
    </form>
  );
}

export function EmbeddedCheckout({
  selection: initialSelection,
  initialPromoCode = '',
  returnPath,
  offer = 'standard',
}: {
  selection: CheckoutSelection;
  initialPromoCode?: string;
  returnPath?: string;
  offer?: OfferProfile;
}) {
  preconnect('https://js.stripe.com', { crossOrigin: 'anonymous' });
  const baseQuantity = (
    initialSelection.quantity === 3 ? 2 : initialSelection.quantity
  ) as 1 | 2;
  const [extras, setExtras] = useState<CheckoutExtras>({
    parkingPlate: initialSelection.parkingPlate === true || initialSelection.quantity === 3,
    bikeRackPlate: initialSelection.bikeRackPlate === true,
    addOns: [],
  });
  const [selectedColor, setSelectedColor] = useState<PlateColor>(initialSelection.plateColor);
  const quantity =
    baseQuantity + Number(extras.parkingPlate) + Number(extras.bikeRackPlate);
  const selection: ActiveSelection = { ...initialSelection, plateColor: selectedColor, quantity };
  const [clientSecret, setClientSecret] = useState('');
  const [paymentIntentId, setPaymentIntentId] = useState('');
  const [publishableKey, setPublishableKey] = useState('');
  const [pricing, setPricing] = useState<CheckoutPricing | null>(null);
  const [error, setError] = useState('');
  const [checkoutStep, setCheckoutStep] = useState<'address' | 'payment'>('address');
  const [email, setEmail] = useState('');
  const [addressDraft, setAddressDraft] = useState<AddressDraft>({
    name: '', line1: '', line2: '', postalCode: '', city: '', phone: '',
  });
  const [deliveryState, setDeliveryState] = useState<GermanState | ''>('');
  const [holidayRegion, setHolidayRegion] = useState('');
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress | null>(null);
  const [addressError, setAddressError] = useState('');
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [requestAttempt, setRequestAttempt] = useState(0);
  const isUpdatingPackage = false;
  const [isUpdatingSelection, setIsUpdatingSelection] = useState(false);
  const checkoutSyncReady = !isUpdatingSelection;
  const cartId = useRef<string | null>(null);
  const product = PRODUCTS[selection.plateType];
  const subtotal =
    getPackagePrice(selection.plateType, selection.plateColor, baseQuantity) +
    (extras.parkingPlate ? PARKING_PLATE_PRICE : 0) +
    (extras.bikeRackPlate ? BIKE_RACK_PLATE_PRICE + (selection.plateColor === 'carbon' ? CARBON_SURCHARGE : 0) : 0);
  const offerEstimate = getCheckoutPricing(selection.plateType, selection.plateColor, baseQuantity, pricing?.promoCode || initialPromoCode || undefined, extras, offer);
  const total = offerEstimate ? offerEstimate.totalCents / 100 : subtotal;
  const offerBreakdown = isUpdatingSelection ? offerEstimate : pricing ?? offerEstimate;
  const deferShipping = returnPath === '/#konfigurator';
  const showShipping = !deferShipping || checkoutStep === 'payment';
  const displayedTotalCents = offerBreakdown
    ? offerBreakdown.totalCents - (showShipping ? 0 : offerBreakdown.shippingCents)
    : Math.round(total * 100);
  const motorcyclePackage = selection.plateType === 'motorcycle' ? getMotorcyclePackage(selection.plateColor, baseQuantity) : null;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 20000);
    cartId.current ??= crypto.randomUUID();
    fetch('/api/create-payment-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plate: initialSelection.plate,
        plateType: initialSelection.plateType,
        seasonStartMonth: initialSelection.seasonStartMonth,
        seasonEndMonth: initialSelection.seasonEndMonth,
        color: initialSelection.plateColor,
        quantity: baseQuantity,
        parkingPlate: initialSelection.parkingPlate === true || initialSelection.quantity === 3,
        bikeRackPlate: initialSelection.bikeRackPlate === true,
        addOns: [],
        cartId: cartId.current,
        promoCode: initialPromoCode || undefined,
        offer,
        attribution: readAttribution(),
      }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = (await response.json()) as PaymentIntentResponse;
        if (!response.ok)
          throw new Error(
            data.error ?? 'Checkout konnte nicht geladen werden.',
          );
        if (
          !data.clientSecret ||
          !data.paymentIntentId ||
          !data.publishableKey ||
          !data.pricing
        )
          throw new Error('Stripe hat unvollständige Zahlungsdaten geliefert.');
        setClientSecret(data.clientSecret);
        setPaymentIntentId(data.paymentIntentId);
        setPublishableKey(data.publishableKey);
        setPricing(data.pricing);
      })
      .catch((requestError) => {
        if (!active) return;
        if (timedOut) {
          setError('Die Verbindung dauert zu lange. Bitte versuche es erneut.');
        } else if (requestError.name !== 'AbortError') {
          setError(requestError.message);
        }
      })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [
    baseQuantity,
    initialSelection.plate,
    initialSelection.plateType,
    initialSelection.seasonStartMonth,
    initialSelection.seasonEndMonth,
    initialSelection.plateColor,
    initialSelection.quantity,
    initialSelection.parkingPlate,
    initialSelection.bikeRackPlate,
    initialPromoCode,
    offer,
    requestAttempt,
  ]);

  async function updateCheckout(
    code: string,
    nextExtras = extras,
    nextColor = selectedColor,
    optimistic = false,
  ): Promise<CheckoutPricing> {
    if (!cartId.current || !paymentIntentId)
      throw new Error('Checkout ist noch nicht bereit.');
    if (optimistic) { setExtras(nextExtras); setIsUpdatingSelection(true); }
    try {
      const response = await fetch('/api/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plate: selection.plate,
          plateType: selection.plateType,
          seasonStartMonth: selection.seasonStartMonth,
          seasonEndMonth: selection.seasonEndMonth,
          color: nextColor,
          quantity: baseQuantity,
          parkingPlate: nextExtras.parkingPlate,
          bikeRackPlate: nextExtras.bikeRackPlate,
          addOns: nextExtras.addOns ?? [],
          cartId: cartId.current,
          paymentIntentId,
          promoCode: code,
          offer,
        }),
      });
      const data = (await response.json()) as PaymentIntentResponse;
      if (!response.ok) {
        const requestError = new Error(
          data.error ?? 'Rabattcode konnte nicht geprüft werden.',
        ) as Error & { status: number };
        requestError.status = response.status;
        throw requestError;
      }
      if (
        !data.pricing ||
        data.paymentIntentId !== paymentIntentId ||
        data.clientSecret !== clientSecret
      ) {
        throw new Error('Zahlungsdaten konnten nicht aktualisiert werden.');
      }
      setPricing(data.pricing);
      setExtras(nextExtras);
      setSelectedColor(nextColor);
      return data.pricing;
    } catch (error) {
      if (optimistic) setExtras(extras);
      throw error;
    } finally {
      if (optimistic) setIsUpdatingSelection(false);
    }
  }

  const stripePromise = useMemo(
    () => (publishableKey ? loadStripe(publishableKey) : null),
    [publishableKey],
  );

  useEffect(() => {
    if (checkoutStep !== 'payment' || !shippingAddress || !paymentIntentId || !cartId.current) return;
    const address = shippingAddress.address;
    void fetch('/api/checkout-address-added', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cartId: cartId.current,
        paymentIntentId,
        email,
        reminderConsent: false,
        address: {
          name: shippingAddress.name,
          line1: address.line1,
          city: address.city,
          postalCode: address.postal_code,
          country: address.country,
        },
      }),
    }).catch(() => {
      // This optional reminder must not delay payment.
    });
  }, [checkoutStep, shippingAddress, paymentIntentId, email]);

  function continueToPayment(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!addressDraft.name.trim() || !addressDraft.line1.trim() || !addressDraft.city.trim()) {
      setAddressError('Bitte vervollständige deine Lieferadresse.');
      return;
    }
    if (!deliveryState || (HOLIDAY_REGIONS[deliveryState] && !holidayRegion)) {
      setAddressError('Bitte wähle Bundesland und gegebenenfalls die Feiertagsregion.');
      return;
    }
    setAddressError('');
    setShippingAddress({
      name: addressDraft.name.trim(),
      phone: addressDraft.phone.trim() || undefined,
      address: {
        line1: addressDraft.line1.trim(),
        line2: addressDraft.line2.trim() || undefined,
        postal_code: addressDraft.postalCode.trim(),
        city: addressDraft.city.trim(),
        country: 'DE',
        state: deliveryState,
      },
    });
    setCheckoutStep('payment');
    captureJourney('/checkout/lieferadresse-bestaetigt');
    trackMetaCheckout('AddShippingInfo');
    if (returnPath?.startsWith('/kennzeichen-bestellen')) trackKennzeichenGtmEvent('kennzeichen_adresse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const backHref =
    returnPath ??
    (isAgriculturePlate(selection.plateType)
      ? '/landmaschinen-kennzeichen#konfigurator'
      : '/#konfigurator');

  return (
    <main className="real-checkout-page shop-checkout">
      <header className="checkout-header">
        <Link className="checkout-logo" href="/">
          <Image src="/kennzeichen-lieferung-logo.png" alt="kennzeichen-lieferung.de" width={2172} height={724} priority />
        </Link>
        {checkoutStep === 'payment' ? <span className="checkout-header-promo">Rabattcode: <strong>neuekennzeichen</strong></span> : <span><LockKeyhole size={15} /> Sicher bestellen</span>}
      </header>
      <button type="button" className="checkout-summary-toggle" aria-expanded={summaryOpen} aria-controls="checkout-order-summary" onClick={() => setSummaryOpen((open) => !open)}>
        <span>Bestellübersicht <ChevronDown size={17} aria-hidden="true" /></span>
        <strong>{formatPrice(displayedTotalCents / 100)}</strong>
      </button>
      <section className={`checkout-order-panel${summaryOpen ? ' is-open' : ''}`} id="checkout-order-summary" aria-label="Bestellübersicht">
        <Link
          className="checkout-back"
          href={backHref}
        >
          <ArrowLeft /> Konfiguration ändern
        </Link>
        <div className="checkout-flow-step checkout-product-block">
          <div className="checkout-order-copy">
            <span>Deine Bestellung</span>
            <h1>Kennzeichen im Überblick</h1>
          </div>
        <div className="real-order-line checkout-product-line">
          <div className="checkout-product-thumbnail">
            <LicensePlate value={selection.plate} type={selection.plateType} seasonStartMonth={selection.seasonStartMonth} seasonEndMonth={selection.seasonEndMonth} color={selection.plateColor} />
            <span>{baseQuantity}</span>
          </div>
          <div>
            <strong>
              {motorcyclePackage ? MOTORCYCLE_PACKAGES[motorcyclePackage].label : `${baseQuantity} × ${product.label}`}
            </strong>
            <span>
              {selection.plate} · {product.size} ·{' '}
              {plateColorLabel(selection.plateColor)}
              {selection.plateType === 'season' && ` · ${formatSeasonMonth(selection.seasonStartMonth ?? 4)}–${formatSeasonMonth(selection.seasonEndMonth ?? 10)}`}
            </span>
          </div>
          <strong>
            {formatPrice(
              offerBreakdown ? (offerBreakdown.unitPriceCents * baseQuantity - offerBreakdown.packageDiscountCents) / 100 : getPackagePrice(
                selection.plateType,
                selection.plateColor,
                baseQuantity,
              ),
            )}
          </strong>
        </div>
        {motorcyclePackage && baseQuantity === 2 && <p className="checkout-preview-note">Das Ersatzschild trägt dieselbe Kombination. Bei Beschädigung lässt du es bei der Zulassungsstelle stempeln.</p>}
        </div>
        <div className="checkout-flow-step checkout-preview-block">
          {selection.plateType !== 'motorcycle' && !isAgriculturePlate(selection.plateType) && (
            <p className="checkout-preview-note">Amtliche Siegel dienen nur der Vorschau und sind nicht im Lieferumfang.</p>
          )}
        {extras.parkingPlate && (
          <div className="real-order-line">
            <span>1 × Parkplatz-Kennzeichen</span>
            <strong>{formatPrice(offerBreakdown ? offerBreakdown.parkingExtraPriceCents / 100 : PARKING_PLATE_PRICE)}</strong>
          </div>
        )}
        {extras.bikeRackPlate && (
          <div className="real-order-line">
            <span>1 × Fahrradträger-Kennzeichen</span>
            <strong>{formatPrice(offerBreakdown ? offerBreakdown.bikeRackExtraPriceCents / 100 : BIKE_RACK_PLATE_PRICE + (selection.plateColor === 'carbon' ? CARBON_SURCHARGE : 0))}</strong>
          </div>
        )}
        {(extras.addOns ?? []).map((id) => <div className="real-order-line" key={id}>
          <span>{ADDONS[id].name}</span><strong>{formatPrice(ADDONS[id].priceCents / 100)}</strong>
        </div>)}
        <div className="real-order-line checkout-subtotal-line">
          <span>Zwischensumme · {quantity} Artikel</span>
          <strong>{formatPrice(offerBreakdown ? (offerBreakdown.subtotalCents - offerBreakdown.packageDiscountCents) / 100 : total)}</strong>
        </div>
        {showShipping && <div className="real-order-line">
          <span>DHL-Versand</span>
          <strong>{(pricing?.shippingCents ?? offerEstimate?.shippingCents ?? 0) > 0 ? formatPrice((pricing?.shippingCents ?? offerEstimate?.shippingCents ?? 0) / 100) : 'Kostenlos'}</strong>
        </div>}
        {pricing && pricing.discountCents > pricing.packageDiscountCents && (
          <div className="real-order-line real-order-discount">
            <span>Rabatt ({pricing.promoCode})</span>
            <strong>−{formatPrice((pricing.discountCents - pricing.packageDiscountCents) / 100)}</strong>
          </div>
        )}
        <div className="real-order-total">
          <span>Gesamt <small>inkl. MwSt.</small></span>
          <strong className="checkout-live-price" key={displayedTotalCents}>
            {formatPrice(displayedTotalCents / 100)}
          </strong>
        </div>
        <p className="checkout-scope">
          Du bestellst geprägte Schilder. Reservierung, Zulassung und amtliche
          Plaketten sind nicht enthalten.
        </p>
        <DinCertificationLink />
        </div>
      </section>
      <section className="checkout-payment-panel">
        {checkoutStep === 'address' ? (
          <form className="real-payment-form checkout-address-form" onSubmit={continueToPayment}>
            <section className="checkout-flow-step">
              <div className="checkout-step-heading checkout-contact-heading">
                <h2>Kontakt</h2>
                <Link href="/konto/login">Anmelden</Link>
              </div>
              <label className="checkout-email">E-Mail-Adresse
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
              </label>
              <div className="checkout-step-heading checkout-section-heading">
                <h2>Lieferung</h2>
                <p>Wohin dürfen wir deine Kennzeichen schicken?</p>
              </div>
              <label className="checkout-email">Vollständiger Name
                <input value={addressDraft.name} onChange={(event) => setAddressDraft({ ...addressDraft, name: event.target.value })} autoComplete="name" required />
              </label>
              <label className="checkout-email">Straße und Hausnummer
                <input value={addressDraft.line1} onChange={(event) => setAddressDraft({ ...addressDraft, line1: event.target.value })} autoComplete="address-line1" required />
              </label>
              <label className="checkout-email">Adresszusatz (optional)
                <input value={addressDraft.line2} onChange={(event) => setAddressDraft({ ...addressDraft, line2: event.target.value })} autoComplete="address-line2" />
              </label>
              <div className="checkout-address-grid">
                <label className="checkout-email">Postleitzahl
                  <input value={addressDraft.postalCode} onChange={(event) => setAddressDraft({ ...addressDraft, postalCode: event.target.value })} autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{5}" title="Bitte gib eine fünfstellige Postleitzahl ein." required />
                </label>
                <label className="checkout-email">Stadt
                  <input value={addressDraft.city} onChange={(event) => setAddressDraft({ ...addressDraft, city: event.target.value })} autoComplete="address-level2" required />
                </label>
              </div>
              <label className="checkout-email">Telefon (optional)
                <input type="tel" value={addressDraft.phone} onChange={(event) => setAddressDraft({ ...addressDraft, phone: event.target.value })} autoComplete="tel" />
              </label>
              <label className="checkout-email">Bundesland der Lieferadresse
                <select value={deliveryState} onChange={(event) => { setDeliveryState(event.target.value as GermanState | ''); setHolidayRegion(''); }} required>
                  <option value="">Bitte auswählen</option>
                  {Object.entries(GERMAN_STATES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                </select>
              </label>
              {deliveryState && HOLIDAY_REGIONS[deliveryState] && <label className="checkout-email">Feiertagsregion der Lieferadresse
                <select value={holidayRegion} onChange={(event) => setHolidayRegion(event.target.value)} required>
                  <option value="">Bitte auswählen</option>
                  {Object.entries(HOLIDAY_REGIONS[deliveryState]).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                </select>
              </label>}
              {showShipping && <div className="checkout-shipping-section">
                <h3>Versand</h3>
                <div className="checkout-shipping-option">
                  <span className="checkout-shipping-radio" aria-hidden="true" />
                  <span><strong>DHL Standardversand</strong></span>
                  <strong>{(offerBreakdown?.shippingCents ?? SHIPPING_CENTS) === 0 ? 'Kostenlos' : formatPrice((offerBreakdown?.shippingCents ?? SHIPPING_CENTS) / 100)}</strong>
                </div>
              </div>}
              {addressError && <p className="checkout-error" role="alert">{addressError}</p>}
              <button className="checkout-continue" type="submit">Weiter zur Zahlung <ArrowRight size={18} /></button>
            </section>
          </form>
        ) : error ? (
          <div className="checkout-load-error">
            <h2>Checkout nicht verfügbar</h2>
            <p>{error}</p>
            <button
              className="button"
              type="button"
              onClick={() => {
                setError('');
                setRequestAttempt((attempt) => attempt + 1);
              }}
            >
              Erneut versuchen
            </button>
            <Link className="button" href="/">
              Zurück zur Konfiguration
            </Link>
          </div>
        ) : clientSecret && stripePromise && pricing && shippingAddress && deliveryState ? (
          <Elements
            stripe={stripePromise}
            options={{
              clientSecret,
              locale: 'de',
              appearance: {
                theme: 'stripe',
                variables: {
                  colorPrimary: '#0069d9',
                  colorText: '#061622',
                  borderRadius: '6px',
                  fontFamily: 'Arial, sans-serif',
                },
              },
            }}
          >
            <PaymentForm
              offer={offer}
              selection={selection}
              extras={extras}
              pricing={offerBreakdown ?? pricing}
              getCartId={() => cartId.current ?? ''}
              paymentIntentId={paymentIntentId}
              onApplyPromo={(code) => updateCheckout(code)}
              onChangeExtra={(nextExtras) =>
                updateCheckout(pricing.promoCode ?? '', nextExtras, selectedColor, true)
              }
              onChangeColor={(nextColor) => updateCheckout(pricing.promoCode ?? '', extras, nextColor, true)}
              isUpdatingPackage={isUpdatingPackage}
              checkoutSyncReady={checkoutSyncReady}
              trackKennzeichenFunnel={returnPath?.startsWith('/kennzeichen-bestellen') === true}
              email={email}
              shippingAddress={shippingAddress}
              deliveryState={deliveryState}
              holidayRegion={holidayRegion}
              onEditAddress={() => setCheckoutStep('address')}
            />
          </Elements>
        ) : (
          <div className="checkout-loading">
            <LoaderCircle className="spin" />
            <strong>Sicherer Checkout wird vorbereitet</strong>
            <span>Der Gesamtbetrag wird serverseitig geprüft.</span>
          </div>
        )}
      </section>
      <footer className="checkout-legal" aria-label="Rechtliche Informationen">
        <Link href="/widerruf">Widerruf</Link>
        <Link href="/liefergarantie">Versand & Lieferung</Link>
        <Link href="/datenschutz">Datenschutz</Link>
        <Link href="/impressum">Impressum</Link>
        <CookieSettingsButton />
      </footer>
    </main>
  );
}
