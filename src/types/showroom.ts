export type CategoryId =
  | 'all'
  | 'tv'
  | 'refrigerator'
  | 'washing-machine'
  | 'ac'
  | 'kitchen';

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  modelCode: string;
  category: Exclude<CategoryId, 'all'>;
  imageUrl: string;
  mrp: number;
  showroomPrice: number;
  shortDescription: string;
  highlights: string[];
  fullSpecs: Record<string, string>;
  warranty: string;
  badge?: string;
  emiStartsAt?: number;
  exchangeBonus?: number;
  inShowroomDisplay: boolean;
  featured: boolean;
  updatedAt: string;
}

export interface PublicShowroomConfig {
  showroomName: string;
  tagline: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  city: string;
  mapLink: string;
  openingHours: string;
  announcementBanner: string;
}

export interface ShowroomConfig extends PublicShowroomConfig {
  adminPin: string;
}

export type BookingType = 'showroom-visit' | 'callback' | 'home-demo';

export type BookingStatus =
  | 'new'
  | 'contacted'
  | 'visited'
  | 'completed'
  | 'cancelled';

export interface Booking {
  id: string;
  bookingRef: string;
  customerName: string;
  phone: string;
  whatsappSame: boolean;
  locality: string;
  bookingType: BookingType;
  preferredDate: string;
  preferredSlot: string;
  productId: string | null;
  productName: string;
  productBrand: string;
  productModel: string;
  productCategory: string;
  productPrice: number | null;
  productImageUrl: string | null;
  exchangeInterest: boolean;
  emiInterest: boolean;
  notes: string;
  status: BookingStatus;
  createdAt: string;
}

export interface CreateBookingPayload {
  customerName: string;
  phone: string;
  whatsappSame: boolean;
  locality: string;
  bookingType: BookingType;
  preferredDate: string;
  preferredSlot: string;
  productId: string | null;
  customInterestLabel?: string;
  exchangeInterest: boolean;
  emiInterest: boolean;
  notes: string;
}

export interface StorefrontResponse {
  config: PublicShowroomConfig;
  products: Product[];
}

export interface AdminDashboardResponse {
  config: PublicShowroomConfig;
  products: Product[];
  bookings: Booking[];
  stats: {
    totalBookings: number;
    newBookings: number;
    visitedBookings: number;
    totalProducts: number;
    displayProducts: number;
  };
}
