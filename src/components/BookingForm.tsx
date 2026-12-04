import { useEffect, useState, type FormEvent } from 'react';
import {
  Banknote,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  RotateCcw,
  ShieldCheck,
  Store,
} from 'lucide-react';
import type {
  Booking,
  BookingType,
  Product,
  PublicShowroomConfig,
} from '../types/showroom';
import { submitBooking } from '../lib/api';
import { buildWhatsAppBookingUrl, formatINR } from '../lib/format';
import { UI_COPY, type Lang } from '../lib/i18n';

interface BookingFormProps {
  config: PublicShowroomConfig;
  products: Product[];
  selectedProduct: Product | null;
  onSelectProduct: (product: Product | null) => void;
  lang: Lang;
  compact?: boolean;
  onSuccessDone?: () => void;
}

const TIME_SLOTS = [
  'Morning (10:00 AM – 1:00 PM)',
  'Afternoon (1:00 PM – 4:00 PM)',
  'Evening (4:00 PM – 8:00 PM)',
  'Late Evening (8:00 PM – 9:30 PM)',
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function BookingForm({
  config,
  products,
  selectedProduct,
  onSelectProduct,
  lang,
  compact = false,
  onSuccessDone,
}: BookingFormProps) {
  const copy = UI_COPY[lang];
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappSame, setWhatsappSame] = useState(true);
  const [locality, setLocality] = useState('');
  const [bookingType, setBookingType] = useState<BookingType>('showroom-visit');
  const [preferredDate, setPreferredDate] = useState(todayIso());
  const [preferredSlot, setPreferredSlot] = useState(TIME_SLOTS[2]);
  const [customInterestLabel, setCustomInterestLabel] = useState('');
  const [exchangeInterest, setExchangeInterest] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    setError(null);
  }, [selectedProduct?.id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const digits = phone.replace(/\D/g, '').slice(-10);
    if (customerName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const booking = await submitBooking({
        customerName: customerName.trim(),
        phone: digits,
        whatsappSame,
        locality: locality.trim(),
        bookingType,
        preferredDate,
        preferredSlot,
        productId: selectedProduct ? selectedProduct.id : null,
        customInterestLabel: selectedProduct
          ? `${selectedProduct.name} (${formatINR(selectedProduct.showroomPrice)})`
          : customInterestLabel.trim() || undefined,
        exchangeInterest,
        emiInterest: false,
        notes: notes.trim(),
      });
      setConfirmedBooking(booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save booking right now.');
    } finally {
      setSubmitting(false);
    }
  }

  function resetForAnother() {
    setConfirmedBooking(null);
    setNotes('');
    setCustomInterestLabel('');
    setError(null);
    if (onSuccessDone) onSuccessDone();
  }

  if (confirmedBooking) {
    const whatsappHref = buildWhatsAppBookingUrl({
      whatsappNumber: config.whatsappNumber,
      showroomName: config.showroomName,
      bookingRef: confirmedBooking.bookingRef,
      customerName: confirmedBooking.customerName,
      phone: confirmedBooking.phone,
      productName: confirmedBooking.productName,
      productModel: confirmedBooking.productModel,
      productPrice: confirmedBooking.productPrice,
      bookingType:
        confirmedBooking.bookingType === 'showroom-visit'
          ? 'Showroom Visit (Live Demo)'
          : confirmedBooking.bookingType === 'callback'
            ? 'Callback Request'
            : 'Home Demo / Measurement',
      preferredDate: confirmedBooking.preferredDate,
      preferredSlot: confirmedBooking.preferredSlot,
      exchangeInterest: confirmedBooking.exchangeInterest,
      notes: confirmedBooking.notes,
    });

    return (
      <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-emerald-600 text-white p-2 shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-flex items-center rounded-md bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[11px] font-bold">
                Booking Confirmed • Cash Only at Showroom (No EMI)
              </span>
              <h3 className="font-display text-xl font-extrabold text-slate-900 mt-1">
                Booking Slip #{confirmedBooking.bookingRef}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                Show this booking number at {config.showroomName} or send it on WhatsApp for priority demo service.
              </p>
            </div>
          </div>
          <img
            src="/images/an-logo.png"
            alt={config.showroomName}
            className="w-11 h-11 rounded-xl bg-white p-1.5 object-contain ring-1 ring-emerald-200 shrink-0"
          />
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            {confirmedBooking.productImageUrl && (
              <img
                src={confirmedBooking.productImageUrl}
                alt={confirmedBooking.productName}
                className="w-16 h-14 rounded-lg bg-slate-100 object-contain p-1 shrink-0"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-blue-700">
                {confirmedBooking.productBrand} • {confirmedBooking.productModel}
              </div>
              <div className="font-bold text-sm sm:text-base text-slate-900 truncate">
                {confirmedBooking.productName}
              </div>
              {confirmedBooking.productPrice !== null && (
                <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                  Showroom Price: {formatINR(confirmedBooking.productPrice)}
                </div>
              )}
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
            <div>
              <dt className="text-slate-500">Customer Name</dt>
              <dd className="font-semibold text-slate-900">{confirmedBooking.customerName}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Mobile Number</dt>
              <dd className="font-semibold text-slate-900">+91 {confirmedBooking.phone}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Preferred Date & Slot</dt>
              <dd className="font-semibold text-slate-900">
                {confirmedBooking.preferredDate} • {confirmedBooking.preferredSlot}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Showroom Address</dt>
              <dd className="font-semibold text-slate-900">{config.address}</dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap gap-2.5 no-print">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 text-sm font-bold shadow-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Send Slip on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-4 py-3 text-sm font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Slip</span>
          </button>

          <a
            href={config.mapLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-4 py-3 text-sm font-semibold"
          >
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Directions</span>
          </a>

          <button
            type="button"
            onClick={resetForAnother}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl text-blue-700 hover:bg-blue-50 px-3 py-3 text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Book Another</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Selected Product Preview Box */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
        <label
          htmlFor={compact ? 'modal-product-select' : 'section-product-select'}
          className="block text-[11px] font-bold uppercase tracking-wider text-blue-800 mb-2"
        >
          {copy.selectedModelLabel}
        </label>

        {selectedProduct ? (
          <div className="flex items-center justify-between gap-3 bg-white rounded-lg p-2.5 border border-blue-100">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={selectedProduct.imageUrl}
                alt={selectedProduct.name}
                className="w-14 h-12 rounded bg-slate-100 object-contain p-1 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-blue-700">
                  {selectedProduct.brand} • {selectedProduct.modelCode}
                </div>
                <div className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                  {selectedProduct.name}
                </div>
                <div className="text-xs font-extrabold text-slate-900 tabular-nums">
                  Showroom Price: {formatINR(selectedProduct.showroomPrice)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectProduct(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 underline shrink-0 cursor-pointer"
            >
              Change
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <select
              id={compact ? 'modal-product-select' : 'section-product-select'}
              value=""
              onChange={(e) => {
                const found = products.find((p) => p.id === e.target.value) ?? null;
                onSelectProduct(found);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-[16px] sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">
                General Showroom Visit / TV & Cooler Package
              </option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatINR(p.showroomPrice)}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={customInterestLabel}
              onChange={(e) => setCustomInterestLabel(e.target.value)}
              placeholder="Optional: e.g. Looking for 55-inch TV + 75L Desert Cooler combo"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[16px] sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* Customer Name & Mobile */}
      <div className="grid sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {copy.customerNameLabel} <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g. Rahul Sharma"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-[16px] sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {copy.mobileLabel} <span className="text-rose-500">*</span>
          </label>
          <div className="flex rounded-xl border border-slate-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-blue-500">
            <span className="inline-flex items-center px-3 bg-slate-50 border-r border-slate-200 text-xs font-bold text-slate-600">
              +91
            </span>
            <input
              type="tel"
              required
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="9876543210"
              className="w-full px-3 py-2.5 text-[16px] sm:text-sm text-slate-900 focus:outline-none tabular-nums"
            />
          </div>
          <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={whatsappSame}
              onChange={(e) => setWhatsappSame(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            <span>Available on WhatsApp</span>
          </label>
        </div>
      </div>

      {/* Booking Mode */}
      <div>
        <span className="block text-xs font-semibold text-slate-700 mb-1.5">
          {copy.bookingTypeLabel}
        </span>
        <div className="grid sm:grid-cols-3 gap-2">
          {[
            { id: 'showroom-visit' as const, label: copy.visitShowroom, icon: Store },
            { id: 'callback' as const, label: copy.requestCallback, icon: Phone },
            { id: 'home-demo' as const, label: copy.homeDemo, icon: MapPin },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = bookingType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBookingType(opt.id)}
                className={`flex items-center gap-2 rounded-xl border min-h-[44px] p-2.5 text-left text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`}
                />
                <span className="leading-tight">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preferred Date, Slot & Locality */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {copy.preferredDateLabel}
          </label>
          <input
            type="date"
            min={todayIso()}
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-2.5 sm:px-3 py-2 text-[15px] sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {copy.preferredSlotLabel}
          </label>
          <select
            value={preferredSlot}
            onChange={(e) => setPreferredSlot(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-2.5 sm:px-3 py-2 text-[15px] sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {copy.localityLabel}
          </label>
          <input
            type="text"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="e.g. Kothrud, Camp"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[16px] sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Cash Only Payment Mode & Exchange Interest */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs sm:text-sm font-semibold text-emerald-800">
          <Banknote className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>Payment Mode: Cash Only at Showroom (No EMI)</span>
        </div>

        <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={exchangeInterest}
            onChange={(e) => setExchangeInterest(e.target.checked)}
            className="rounded border-slate-300 text-blue-600"
          />
          <span>Interested in Old Appliance Exchange</span>
        </label>
      </div>

      <div>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any message or question? (e.g. wall mount availability, festive discount, bulk order)"
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="space-y-2 pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B91C1C] to-[#991B1B] hover:from-[#991B1B] hover:to-[#7F1D1D] disabled:bg-rose-400 text-white px-5 py-3.5 text-sm sm:text-base font-bold shadow-md transition-colors cursor-pointer"
        >
          <CalendarCheck className="w-5 h-5" />
          <span>{submitting ? copy.submitting : copy.submitBooking}</span>
        </button>

        <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{copy.noChargeNote}</span>
        </p>
      </div>
    </form>
  );
}
