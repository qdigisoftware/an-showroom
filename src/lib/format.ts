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
  all: { en: 'All (TV & Cooler)', hi: 'सभी (TV व कूलर)' },
  tv: { en: 'TV', hi: 'टीवी (TV)' },
  cooler: { en: 'Cooler', hi: 'कूलर (Cooler)' },
};

export function getProductImages(
  product: Pick<{ imageUrl: string; galleryImages?: string[] }, 'imageUrl' | 'galleryImages'>
): string[] {
  const combined = [product.imageUrl, ...(product.galleryImages || [])]
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter(Boolean);
  return Array.from(new Set(combined));
}

export type ParsedVideo =
  | { kind: 'youtube'; embedUrl: string }
  | { kind: 'video'; src: string }
  | null;

export function parseProductVideo(rawUrl?: string): ParsedVideo {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/images/')) {
    return { kind: 'video', src: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;

    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let ytId: string | null = null;
    if (host === 'youtu.be') {
      ytId = parsed.pathname.slice(1).split('/')[0] || null;
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        ytId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/embed/')) {
        ytId = parsed.pathname.split('/')[2] || null;
      }
    }

    if (ytId && /^[a-zA-Z0-9_-]{11}$/.test(ytId)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube.com/embed/${ytId}?rel=0`,
      };
    }

    return { kind: 'video', src: parsed.toString() };
  } catch {
    return null;
  }
}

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
  emiInterest?: boolean;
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
    `*Payment Mode:* Cash Only at Showroom (No EMI)`,
    params.exchangeInterest ? `*Old Appliance Exchange:* Yes` : '',
    params.notes ? `*Notes:* ${params.notes}` : '',
    ``,
    `_(Booked via AN Electronic Digital Catalog — Cash Only, No EMI)_`,
  ].filter(Boolean);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}
