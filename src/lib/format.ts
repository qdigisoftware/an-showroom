import type { CategoryId } from '../types/showroom';

export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function calcDiscountPercent(mrp: number, showroomPrice: number): number {
  if (!mrp || mrp <= showroomPrice) return 0;
  return Math.round(((mrp - showroomPrice) / mrp) * 100);
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const CATEGORY_LABELS: Record<CategoryId, { en: string; hi: string }> = {
  all: { en: 'All Products', hi: 'सभी प्रोडक्ट' },
  tv: { en: 'Smart TVs', hi: 'स्मार्ट टीवी (TV)' },
  refrigerator: { en: 'Refrigerators', hi: 'फ्रिज (Refrigerator)' },
  'washing-machine': { en: 'Washing Machines', hi: 'वॉशिंग मशीन' },
  ac: { en: 'Air Conditioners', hi: 'एयर कंडीशनर (AC)' },
  kitchen: { en: 'Kitchen & Purifiers', hi: 'किचन व प्यूरीफायर' },
};

export function buildWhatsAppBookingUrl(params: {
  whatsappNumber: string;
  showroomName: string;
  bookingRef: string;
  customerName: string;
  phone: string;
  productName: string;
  productModel?: string;
  productPrice?: number | null;
  bookingType: string;
  preferredDate: string;
  preferredSlot: string;
  exchangeInterest: boolean;
  emiInterest: boolean;
  notes?: string;
}): string {
  const digits = params.whatsappNumber.replace(/\D/g, '');
  const lines = [
    `Hello *${params.showroomName}* Team!`,
    `New Showroom Booking Request (${params.bookingRef})`,
    ``,
    `*Product:* ${params.productName}`,
    params.productModel ? `*Model:* ${params.productModel}` : '',
    params.productPrice ? `*Showroom Price:* ${formatINR(params.productPrice)}` : '',
    `*Customer:* ${params.customerName}`,
    `*Mobile:* +91 ${params.phone}`,
    `*Visit/Mode:* ${params.bookingType}`,
    `*Preferred Date & Slot:* ${params.preferredDate} • ${params.preferredSlot}`,
    params.emiInterest ? `*EMI Enquiry:* Yes, need 0% / easy EMI options` : '',
    params.exchangeInterest ? `*Old Appliance Exchange:* Yes` : '',
    params.notes ? `*Notes:* ${params.notes}` : '',
    ``,
    `_(Booked via AN Showroom Digital Catalog — No Online Payment)_`,
  ].filter(Boolean);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}
