import React, { useEffect, useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  CreditCard,
  Smartphone,
  Landmark,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatINR, getEffectivePrice, isValidIndianPin } from '../lib/api';
import { Order } from '../types';
import { getPageLang, PAGE_TRANSLATIONS } from '../lib/i18n';

export const CartDrawer: React.FC = () => {
  const { items, isOpen, setIsOpen, updateQuantity, removeItem, clearCart, subtotalInr } = useCart();
  const { user, language } = useAuth();
  const t = PAGE_TRANSLATIONS[getPageLang(language)];

  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [buyerName, setBuyerName] = useState(user?.name || '');
  const [buyerPhone, setBuyerPhone] = useState(user?.phone || '');

  useEffect(() => {
    setBuyerName(user?.name || '');
    setBuyerPhone(user?.phone || '');
  }, [user]);
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Karnataka');
  const [pinCode, setPinCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'Net Banking'>('UPI');
  const [upiId, setUpiId] = useState('ananya@okhdfcbank');
  const [bankName, setBankName] = useState('State Bank of India');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!isOpen) return null;

  const gstInr = Math.round(subtotalInr * 0.12);
  const shippingInr = subtotalInr === 0 ? 0 : subtotalInr >= 3000 ? 0 : 149;
  const grandTotal = subtotalInr + gstInr + shippingInr;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isValidIndianPin(pinCode)) {
      setError('Please enter a valid 6-digit Indian PIN code (e.g., 560001).');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(buyerPhone.trim())) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await apiFetch<Order>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          user_id: user?.id || null,
          buyer_name: buyerName,
          buyer_phone: buyerPhone,
          address_line: addressLine,
          city,
          state: stateName,
          pin_code: pinCode,
          payment_method:
            paymentMethod === 'UPI'
              ? `UPI (${upiId})`
              : paymentMethod === 'Net Banking'
              ? `Net Banking (${bankName})`
              : 'Credit / Debit Card',
          items: items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        }),
      });
      setConfirmedOrder(order);
      clearCart();
      setStep('success');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setIsOpen(false);
    if (step === 'success') {
      setStep('cart');
      setConfirmedOrder(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-indigoHeritage/50 backdrop-blur-sm">
      <div className="w-full max-w-md bg-ivory h-full shadow-2xl flex flex-col border-l border-ivory-300">
        {/* Header */}
        <div className="px-6 py-4 bg-indigoHeritage text-ivory flex items-center justify-between">
          <div className="flex items-center gap-2">
            {step === 'checkout' && (
              <button
                onClick={() => setStep('cart')}
                className="p-1 rounded-full hover:bg-white/10 mr-1"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <ShoppingBag className="w-5 h-5 text-mustard" />
            <h2 className="font-serif text-xl font-bold">
              {step === 'cart' && t.cartTitle}
              {step === 'checkout' && 'Checkout & Delivery'}
              {step === 'success' && 'Order Confirmed'}
            </h2>
          </div>
          <button onClick={resetAndClose} className="p-1 rounded-full hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-terracotta/10 border border-terracotta/30 text-terracotta text-xs font-semibold">
              {error}
            </div>
          )}

          {step === 'cart' && (
            items.length === 0 ? (
              <div className="text-center py-16 space-y-3">
                <ShoppingBag className="w-12 h-12 text-ivory-400 mx-auto" />
                <h3 className="font-serif text-2xl font-bold text-indigoHeritage">{t.cartEmptyTitle}</h3>
                <p className="text-sm text-charcoal-muted">
                  Explore handmade GI-tagged treasures directly from Indian artisan clusters.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex gap-3 p-3 bg-white rounded-2xl border border-ivory-300 shadow-sm"
                  >
                    <img
                      src={product.image_url}
                      alt={product.title}
                      className="w-20 h-20 rounded-xl object-cover shrink-0 bg-ivory-200"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-serif text-base font-bold text-indigoHeritage truncate">
                        {product.title}
                      </h4>
                      <p className="text-xs text-charcoal-muted">
                        {product.artisan_name} • {product.state}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-bold text-sm text-terracotta">
                          {formatINR(getEffectivePrice(product.price_inr, product.discount_percent) * quantity)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => updateQuantity(product.id, quantity - 1)}
                            className="w-6 h-6 rounded-lg bg-ivory-200 flex items-center justify-center hover:bg-ivory-300"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold w-5 text-center">{quantity}</span>
                          <button
                            onClick={() => updateQuantity(product.id, quantity + 1)}
                            className="w-6 h-6 rounded-lg bg-ivory-200 flex items-center justify-center hover:bg-ivory-300"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => removeItem(product.id)}
                            className="ml-1 text-charcoal-muted hover:text-terracotta"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                  Delivery Address (India)
                </h3>
                <input
                  required
                  placeholder="Full Name"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-ivory-300 text-sm"
                />
                <input
                  required
                  placeholder="10-Digit Mobile Number"
                  maxLength={10}
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-ivory-300 text-sm"
                />
                <input
                  required
                  placeholder="House / Street / Landmark"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-ivory-300 text-sm"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-white border border-ivory-300 text-sm"
                  />
                  <input
                    required
                    placeholder="State"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-white border border-ivory-300 text-sm"
                  />
                </div>
                <div>
                  <input
                    required
                    maxLength={6}
                    placeholder="6-Digit PIN Code (e.g. 560001)"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-white border text-sm ${
                      pinCode.length === 6 && !isValidIndianPin(pinCode)
                        ? 'border-terracotta'
                        : 'border-ivory-300'
                    }`}
                  />
                  {pinCode.length === 6 && (
                    <span
                      className={`text-[11px] font-semibold mt-1 block ${
                        isValidIndianPin(pinCode) ? 'text-emerald-700' : 'text-terracotta'
                      }`}
                    >
                      {isValidIndianPin(pinCode)
                        ? '✓ Serviceable Indian PIN code verified'
                        : 'Invalid PIN code format'}
                    </span>
                  )}
                </div>
              </div>

              {/* Payment Options */}
              <div className="space-y-2.5 pt-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                  Select Payment Method
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'UPI' as const, icon: Smartphone, label: 'UPI' },
                    { id: 'Card' as const, icon: CreditCard, label: 'Cards' },
                    { id: 'Net Banking' as const, icon: Landmark, label: 'NetBank' },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        paymentMethod === opt.id
                          ? 'bg-indigoHeritage text-ivory border-indigoHeritage'
                          : 'bg-white text-charcoal border-ivory-300 hover:border-terracotta'
                      }`}
                    >
                      <opt.icon className="w-4 h-4 mx-auto mb-1" />
                      <span className="text-xs font-semibold">{opt.label}</span>
                    </button>
                  ))}
                </div>

                {paymentMethod === 'UPI' && (
                  <div className="p-3 rounded-xl bg-white border border-ivory-300 space-y-1.5">
                    <label className="text-[11px] font-semibold text-charcoal-muted">
                      Enter UPI ID (GPay, PhonePe, BHIM)
                    </label>
                    <input
                      required
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-ivory border border-ivory-300 text-xs font-medium"
                    />
                  </div>
                )}

                {paymentMethod === 'Card' && (
                  <div className="p-3 rounded-xl bg-white border border-ivory-300 space-y-2">
                    <input
                      required
                      defaultValue="4532 •••• •••• 8842"
                      className="w-full px-3 py-2 rounded-lg bg-ivory border border-ivory-300 text-xs"
                      placeholder="Card Number"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        defaultValue="09/29"
                        className="px-3 py-2 rounded-lg bg-ivory border border-ivory-300 text-xs"
                        placeholder="MM/YY"
                      />
                      <input
                        required
                        defaultValue="412"
                        className="px-3 py-2 rounded-lg bg-ivory border border-ivory-300 text-xs"
                        placeholder="CVV"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'Net Banking' && (
                  <div className="p-3 rounded-xl bg-white border border-ivory-300">
                    <select
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-ivory border border-ivory-300 text-xs font-semibold"
                    >
                      <option>State Bank of India</option>
                      <option>HDFC Bank</option>
                      <option>ICICI Bank</option>
                      <option>Axis Bank</option>
                      <option>Kotak Mahindra Bank</option>
                    </select>
                  </div>
                )}
              </div>
            </form>
          )}

          {step === 'success' && confirmedOrder && (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <span className="text-xs uppercase tracking-widest text-terracotta font-bold">
                  Direct Artisan Order Placed
                </span>
                <h3 className="font-serif text-3xl font-bold text-indigoHeritage mt-1">
                  Dhanyavaad, {confirmedOrder.buyer_name}!
                </h3>
                <p className="text-xs text-charcoal-muted mt-1">
                  Order Reference: <strong className="text-indigoHeritage">{confirmedOrder.order_code}</strong>
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-ivory-300 p-4 text-left space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-charcoal-muted">Delivering to:</span>
                  <span className="font-semibold text-right">
                    {confirmedOrder.city}, {confirmedOrder.state} — {confirmedOrder.pin_code}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-charcoal-muted">Payment:</span>
                  <span className="font-semibold">{confirmedOrder.payment_method}</span>
                </div>
                <div className="flex justify-between border-t border-ivory-200 pt-2">
                  <span className="font-bold text-indigoHeritage">Total Paid (incl. GST):</span>
                  <span className="font-bold text-terracotta">{formatINR(confirmedOrder.total_inr)}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-mustard/15 border border-mustard/30 text-xs text-indigoHeritage flex items-center gap-2 text-left">
                <ShieldCheck className="w-5 h-5 text-mustard-700 shrink-0" />
                <span>
                  100% of the craft price ({formatINR(confirmedOrder.subtotal_inr)}) has been credited directly to the artisan studio’s payout ledger.
                </span>
              </div>

              <button
                onClick={resetAndClose}
                className="w-full py-3 rounded-xl bg-indigoHeritage text-ivory font-semibold hover:bg-terracotta transition-colors"
              >
                Continue Exploring Crafts
              </button>
            </div>
          )}
        </div>

        {/* Footer Breakdown */}
        {step !== 'success' && items.length > 0 && (
          <div className="p-6 bg-white border-t border-ivory-300 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-charcoal-light">
                <span>Craft Subtotal (100% to Artisans)</span>
                <span className="font-semibold">{formatINR(subtotalInr)}</span>
              </div>
              <div className="flex justify-between text-charcoal-light">
                <span>Handicraft GST (12%: 6% CGST + 6% SGST)</span>
                <span className="font-semibold">{formatINR(gstInr)}</span>
              </div>
              <div className="flex justify-between text-charcoal-light">
                <span>Insured Craft Shipping</span>
                <span className="font-semibold text-emerald-700">
                  {shippingInr === 0 ? 'FREE' : formatINR(shippingInr)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-indigoHeritage pt-2 border-t border-ivory-200">
                <span>Grand Total</span>
                <span>{formatINR(grandTotal)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                onClick={() => {
                  if (!buyerName && user?.name) setBuyerName(user.name);
                  setStep('checkout');
                }}
                className="w-full py-3.5 rounded-xl bg-terracotta text-white font-semibold hover:bg-terracotta-600 transition-colors shadow-warm"
              >
                {t.cartCheckout}
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-terracotta text-white font-semibold hover:bg-terracotta-600 transition-colors shadow-warm"
              >
                {submitting ? 'Confirming Payment...' : `Pay ${formatINR(grandTotal)} & Place Order`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
