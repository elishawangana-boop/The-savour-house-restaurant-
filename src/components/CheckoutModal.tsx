import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Loader2, ShieldCheck, Smartphone, Truck, Utensils, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatKes } from '../data/demoData';
import { createOrder } from '../services/firestoreService';
import type { FulfillmentType, OrderItemSnapshot, PaymentMethod, PaymentStatus } from '../types';

interface ValidatedOrderQuote {
  orderRef: string;
  items: OrderItemSnapshot[];
  subtotalKes: number;
  deliveryFeeKes: number;
  discountKes: number;
  totalKes: number;
  appliedPromoCode: string | null;
  pricingSignature: string;
}

export const CheckoutModal: React.FC = () => {
  const {
    checkoutModalOpen,
    setCheckoutModalOpen,
    cart,
    user,
    profile,
    settings,
    clearCart,
    showToast,
    navigate,
    refreshNotifications,
  } = useApp();

  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mpesa');

  const [quote, setQuote] = useState<ValidatedOrderQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [mpesaMode, setMpesaMode] = useState<'live' | 'sandbox' | 'sandbox-simulation'>('sandbox-simulation');
  const [mpesaCheckoutId, setMpesaCheckoutId] = useState<string | null>(null);
  const [mpesaStatusNote, setMpesaStatusNote] = useState<string | null>(null);
  const [mpesaReceipt, setMpesaReceipt] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrderRef, setConfirmedOrderRef] = useState<string | null>(null);

  useEffect(() => {
    if (!checkoutModalOpen) return;
    setCustomerName(profile?.displayName || user?.displayName || '');
    setCustomerPhone(profile?.phone || '');
    const firstAddr = profile?.savedAddresses?.[0];
    if (firstAddr && !deliveryAddress) {
      setDeliveryAddress(`${firstAddr.street}, ${firstAddr.area}`);
    }
    setConfirmedOrderRef(null);
    setMpesaCheckoutId(null);
    setMpesaStatusNote(null);
    setMpesaReceipt(undefined);

    fetch('/api/mpesa/status')
      .then((r) => r.json())
      .then((d: { mode?: 'live' | 'sandbox' | 'sandbox-simulation' }) => {
        if (d.mode) setMpesaMode(d.mode);
      })
      .catch(() => {});
  }, [checkoutModalOpen, profile, user, deliveryAddress]);

  // Adjust payment method automatically when toggling delivery vs collection
  useEffect(() => {
    if (fulfillmentType === 'delivery' && paymentMethod === 'coc') {
      setPaymentMethod(settings.mpesaEnabled ? 'mpesa' : 'cod');
    }
    if (fulfillmentType === 'collection' && paymentMethod === 'cod') {
      setPaymentMethod(settings.mpesaEnabled ? 'mpesa' : 'coc');
    }
  }, [fulfillmentType, paymentMethod, settings.mpesaEnabled, settings.codEnabled, settings.cocEnabled]);

  const fetchServerQuote = async (codeOverride?: string) => {
    if (cart.length === 0) return;
    setQuoteLoading(true);
    setQuoteError(null);
    try {
      const res = await fetch('/api/orders/validate-and-sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((c) => ({
            itemId: c.item.id,
            quantity: c.quantity,
            customizationLabel: c.selectedCustomization?.label,
            notes: c.notes,
          })),
          fulfillmentType,
          promoCode: (codeOverride ?? promoCode).trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuoteError(data.error || 'Could not calculate order total.');
        setQuote(null);
        return;
      }
      setQuote(data as ValidatedOrderQuote);
    } catch {
      setQuoteError('Unable to reach pricing server. Please try again.');
    } finally {
      setQuoteLoading(false);
    }
  };

  useEffect(() => {
    if (checkoutModalOpen && cart.length > 0 && !confirmedOrderRef) {
      void fetchServerQuote();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutModalOpen, fulfillmentType]);

  if (!checkoutModalOpen) return null;

  const initiateMpesaPrompt = async () => {
    if (!quote) return;
    if (!customerPhone.trim()) {
      setQuoteError('Please enter your Kenyan M-Pesa phone number first.');
      return;
    }
    setSubmitting(true);
    setQuoteError(null);
    try {
      const res = await fetch('/api/mpesa/stk-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderRef: quote.orderRef,
          phone: customerPhone,
          amountKes: quote.totalKes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuoteError(data.error || 'M-Pesa request failed.');
        return;
      }
      setMpesaCheckoutId(data.checkoutRequestId);
      setMpesaStatusNote(data.message);
      showToast('M-Pesa prompt initiated. Complete verification to continue.', 'info');
    } catch {
      setQuoteError('Could not reach payment service.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxOutcome = async (outcome: 'confirm' | 'cancel') => {
    if (!mpesaCheckoutId) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/mpesa/sandbox-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkoutRequestId: mpesaCheckoutId, outcome }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuoteError(data.error || 'Verification failed.');
        return;
      }
      setMpesaStatusNote(data.message);
      if (outcome === 'confirm' && data.mpesaReceipt) {
        setMpesaReceipt(data.mpesaReceipt);
        showToast(`Sandbox reference ${data.mpesaReceipt} recorded for staff verification.`, 'success');
      } else {
        setMpesaCheckoutId(null);
        showToast('Sandbox payment cancelled.', 'info');
      }
    } catch {
      setQuoteError('Could not confirm sandbox prompt.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !quote) return;
    if (!customerName.trim() || !customerPhone.trim()) {
      setQuoteError('Name and phone number are required.');
      return;
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress.trim()) {
      setQuoteError('Please provide a delivery address.');
      return;
    }

    setSubmitting(true);
    setQuoteError(null);
    try {
      let paymentStatus: PaymentStatus = 'pending';
      if (paymentMethod === 'cod') paymentStatus = 'cash_on_delivery';
      if (paymentMethod === 'coc') paymentStatus = 'cash_on_collection';
      if (paymentMethod === 'mpesa') {
        paymentStatus = mpesaCheckoutId || mpesaReceipt ? 'awaiting_verification' : 'pending';
      }

      await createOrder({
        userId: user.uid,
        orderRef: quote.orderRef,
        customerName: customerName.trim(),
        customerEmail: user.email || '',
        customerPhone: customerPhone.trim(),
        fulfillmentType,
        ...(fulfillmentType === 'delivery' ? { deliveryAddress: deliveryAddress.trim() } : {}),
        ...(deliveryNotes.trim() ? { deliveryNotes: deliveryNotes.trim() } : {}),
        items: quote.items,
        subtotalKes: quote.subtotalKes,
        deliveryFeeKes: quote.deliveryFeeKes,
        discountKes: quote.discountKes,
        totalKes: quote.totalKes,
        ...(quote.appliedPromoCode ? { promoCode: quote.appliedPromoCode } : {}),
        paymentMethod,
        paymentStatus,
        ...(mpesaReceipt ? { mpesaReference: mpesaReceipt } : {}),
        status: 'pending',
        pricingSignature: quote.pricingSignature,
      });

      setConfirmedOrderRef(quote.orderRef);
      clearCart();
      await refreshNotifications();
      showToast(`Order ${quote.orderRef} submitted.`, 'success');
    } catch (err) {
      setQuoteError(
        err instanceof Error && err.message.includes('Missing or insufficient')
          ? 'Please ensure your account email is verified before placing an order.'
          : 'Could not save order right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#1A1918]/60 backdrop-blur-[2px]"
        onClick={() => !submitting && setCheckoutModalOpen(false)}
      />
      <div
        role="dialog"
        aria-label="Checkout"
        className="relative z-10 w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#FAF7F2] rounded-2xl shadow-2xl border border-[#1A1918]/10"
      >
        <div className="sticky top-0 z-10 bg-[#FAF7F2] px-6 py-4 border-b border-[#1A1918]/10 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">
            {confirmedOrderRef ? 'Order Received' : 'Checkout'}
          </h2>
          <button
            onClick={() => setCheckoutModalOpen(false)}
            aria-label="Close checkout"
            className="w-9 h-9 rounded-lg hover:bg-[#1A1918]/5 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrderRef ? (
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-[#2E6B46]/10 text-[#2E6B46] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#6B6359]">Order Reference</p>
              <p className="font-mono text-2xl font-semibold text-[#1A1918] tabular-nums mt-1">
                {confirmedOrderRef}
              </p>
            </div>
            <p className="text-sm text-[#4A453F] max-w-md mx-auto leading-relaxed">
              Thank you for ordering with The Savour House. Our kitchen team will confirm your order shortly.
              {paymentMethod === 'mpesa' &&
                ' Because M-Pesa runs in verification mode, payment status stays flagged until confirmed.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                onClick={() => {
                  setCheckoutModalOpen(false);
                  navigate('account');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium hover:bg-[#2A2724] cursor-pointer"
              >
                Track Order
              </button>
              <button
                onClick={() => {
                  setCheckoutModalOpen(false);
                  navigate('menu');
                }}
                className="px-5 py-2.5 rounded-lg border border-[#1A1918]/20 text-[#1A1918] text-sm font-medium hover:bg-white cursor-pointer"
              >
                Back to Menu
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="p-6 space-y-6">
            {/* Fulfillment */}
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-[#4A453F]">Fulfillment Method</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    fulfillmentType === 'delivery'
                      ? 'bg-[#1A1918] text-[#FAF7F2] border-[#1A1918]'
                      : 'bg-white text-[#1A1918] border-[#1A1918]/12 hover:border-[#1A1918]/30'
                  }`}
                >
                  <Truck className="w-4 h-4" />
                  Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillmentType('collection')}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    fulfillmentType === 'collection'
                      ? 'bg-[#1A1918] text-[#FAF7F2] border-[#1A1918]'
                      : 'bg-white text-[#1A1918] border-[#1A1918]/12 hover:border-[#1A1918]/30'
                  }`}
                >
                  <Utensils className="w-4 h-4" />
                  Collection
                </button>
              </div>
            </div>

            {/* Contact Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4A453F] mb-1.5">Full Name</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#1A1918]/15 text-sm focus:border-[#B8924A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A453F] mb-1.5">
                  Phone Number (M-Pesa ready)
                </label>
                <input
                  required
                  placeholder="0712 345 678"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#1A1918]/15 text-sm tabular-nums focus:border-[#B8924A] focus:outline-none"
                />
              </div>
            </div>

            {fulfillmentType === 'delivery' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A453F] mb-1.5">
                    Delivery Address
                  </label>
                  <input
                    required
                    placeholder="Street, building, estate, Westlands"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#1A1918]/15 text-sm focus:border-[#B8924A] focus:outline-none"
                  />
                </div>
                {profile?.savedAddresses && profile.savedAddresses.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {profile.savedAddresses.map((addr) => (
                      <button
                        type="button"
                        key={addr.id}
                        onClick={() => setDeliveryAddress(`${addr.street}, ${addr.area}`)}
                        className="text-xs px-3 py-1 rounded-md bg-white border border-[#1A1918]/12 hover:border-[#B8924A] text-[#4A453F] cursor-pointer"
                      >
                        Use {addr.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4A453F] mb-1.5">
                Order Notes (Optional)
              </label>
              <input
                placeholder="Allergies, gate code, or cutlery preferences"
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#1A1918]/15 text-sm focus:border-[#B8924A] focus:outline-none"
              />
            </div>

            {/* Promo code */}
            <div className="flex gap-2">
              <input
                placeholder="Promo code (e.g. WELCOME10)"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                className="flex-1 px-3.5 py-2.5 rounded-lg bg-white border border-[#1A1918]/15 text-sm font-mono uppercase focus:border-[#B8924A] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void fetchServerQuote(promoCode)}
                className="px-4 py-2.5 rounded-lg bg-[#EFE9DD] text-[#1A1918] text-sm font-medium hover:bg-[#E4DCCD] cursor-pointer whitespace-nowrap"
              >
                Apply
              </button>
            </div>

            {/* Payment Method */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-[#4A453F]">Payment Method</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {settings.mpesaEnabled && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('mpesa')}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'mpesa'
                        ? 'bg-white border-[#B85437] ring-1 ring-[#B85437]'
                        : 'bg-white border-[#1A1918]/12 hover:border-[#1A1918]/30'
                    }`}
                  >
                    <Smartphone className="w-5 h-5 text-[#2E6B46] shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-[#1A1918]">M-Pesa Daraja</p>
                      <p className="text-xs text-[#6B6359]">
                        {mpesaMode === 'live' ? 'STK Push' : 'Sandbox Verification'}
                      </p>
                    </div>
                  </button>
                )}

                {fulfillmentType === 'delivery' && settings.codEnabled && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'bg-white border-[#B85437] ring-1 ring-[#B85437]'
                        : 'bg-white border-[#1A1918]/12 hover:border-[#1A1918]/30'
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-[#8C6B2D] shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-[#1A1918]">Cash on Delivery</p>
                      <p className="text-xs text-[#6B6359]">Pay rider on arrival</p>
                    </div>
                  </button>
                )}

                {fulfillmentType === 'collection' && settings.cocEnabled && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('coc')}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'coc'
                        ? 'bg-white border-[#B85437] ring-1 ring-[#B85437]'
                        : 'bg-white border-[#1A1918]/12 hover:border-[#1A1918]/30'
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-[#8C6B2D] shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-[#1A1918]">Cash on Collection</p>
                      <p className="text-xs text-[#6B6359]">Pay at the counter</p>
                    </div>
                  </button>
                )}
              </div>

              {paymentMethod === 'mpesa' && (
                <div className="bg-white rounded-xl border border-[#1A1918]/10 p-4 space-y-3">
                  <div className="flex items-start gap-2.5 text-xs text-[#4A453F]">
                    <ShieldCheck className="w-4 h-4 text-[#8C6B2D] mt-0.5 shrink-0" />
                    <p>
                      {mpesaMode === 'live'
                        ? 'Send an STK Push directly to your phone. Order status waits for verified Daraja callback.'
                        : 'Sandbox Test Mode: Send a test prompt below. We never claim a payment succeeded without explicit verification.'}
                    </p>
                  </div>

                  {!mpesaCheckoutId && quote && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void initiateMpesaPrompt()}
                      className="px-4 py-2 rounded-lg bg-[#2E6B46] text-white text-xs font-medium hover:bg-[#245638] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Initiate M-Pesa Prompt ({formatKes(quote.totalKes)})
                    </button>
                  )}

                  {mpesaCheckoutId && (
                    <div className="space-y-2.5 pt-1 border-t border-[#1A1918]/10">
                      <p className="text-xs font-mono text-[#1A1918]">
                        Ref: {mpesaCheckoutId}
                        {mpesaReceipt ? ` · Receipt: ${mpesaReceipt}` : ''}
                      </p>
                      {mpesaStatusNote && <p className="text-xs text-[#6B6359]">{mpesaStatusNote}</p>}
                      {mpesaMode === 'sandbox-simulation' && !mpesaReceipt && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handleSandboxOutcome('confirm')}
                            className="px-3 py-1.5 rounded-lg bg-[#2E6B46] text-white text-xs font-medium cursor-pointer"
                          >
                            Simulate Verified Callback
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSandboxOutcome('cancel')}
                            className="px-3 py-1.5 rounded-lg border border-[#1A1918]/20 text-xs font-medium cursor-pointer"
                          >
                            Cancel Prompt
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Server-Calculated Totals */}
            <div className="bg-white rounded-xl border border-[#1A1918]/10 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#6B6359] pb-2 border-b border-[#1A1918]/8">
                <span>Server-Verified Order Summary</span>
                {quoteLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              </div>
              {quote ? (
                <>
                  <div className="flex justify-between text-sm text-[#4A453F]">
                    <span>Subtotal ({quote.items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                    <span className="font-mono tabular-nums">{formatKes(quote.subtotalKes)}</span>
                  </div>
                  {quote.discountKes > 0 && (
                    <div className="flex justify-between text-sm text-[#2E6B46]">
                      <span>Discount ({quote.appliedPromoCode})</span>
                      <span className="font-mono tabular-nums">-{formatKes(quote.discountKes)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm text-[#4A453F]">
                    <span>Delivery Fee</span>
                    <span className="font-mono tabular-nums">
                      {quote.deliveryFeeKes === 0 ? 'Free' : formatKes(quote.deliveryFeeKes)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#1A1918] pt-2 border-t border-[#1A1918]/10">
                    <span>Total Due</span>
                    <span className="font-mono tabular-nums">{formatKes(quote.totalKes)}</span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#6B6359]">Calculating verified pricing…</p>
              )}
            </div>

            {quoteError && (
              <p className="text-sm text-[#96412A] bg-[#B85437]/10 px-4 py-2.5 rounded-lg">
                {quoteError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !quote || quoteLoading}
              className="w-full py-3.5 px-5 rounded-xl bg-[#B85437] text-white font-medium text-sm hover:bg-[#96412A] transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Place Order {quote ? `· ${formatKes(quote.totalKes)}` : ''}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
