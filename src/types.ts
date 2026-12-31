export type StaffRole = 'OWNER' | 'MANAGER' | 'STAFF';
export type UserRole = 'customer' | StaffRole;

export type PageRoute =
  | 'home'
  | 'menu'
  | 'reservations'
  | 'about'
  | 'gallery'
  | 'contact'
  | 'account'
  | 'admin';

export interface SavedAddress {
  id: string;
  label: string;
  street: string;
  area: string;
  notes?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  photoURL?: string;
  role: 'customer';
  savedAddresses?: SavedAddress[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffMember {
  id?: string;
  uid: string;
  email: string;
  displayName: string;
  role: StaffRole;
  active: boolean;
  assignedArea?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  active: boolean;
}

export interface MenuCustomizationOption {
  label: string;
  extraKes: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  priceKes: number;
  categorySlug: string;
  categoryName: string;
  imageUrl?: string;
  available: boolean;
  featured: boolean;
  popular: boolean;
  prepMinutes?: number;
  dietary?: string[];
  customizations?: MenuCustomizationOption[];
}

export interface CartItem {
  cartKey: string;
  item: MenuItem;
  quantity: number;
  selectedCustomization?: MenuCustomizationOption;
  notes?: string;
}

export interface OrderItemSnapshot {
  itemId: string;
  name: string;
  unitPriceKes: number;
  quantity: number;
  customizationLabel?: string;
  customizationExtraKes?: number;
  lineTotalKes: number;
  notes?: string;
}

export type FulfillmentType = 'delivery' | 'collection';
export type PaymentMethod = 'mpesa' | 'cod' | 'coc';
export type PaymentStatus =
  | 'pending'
  | 'awaiting_verification'
  | 'paid'
  | 'failed'
  | 'cash_on_delivery'
  | 'cash_on_collection';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export interface Order {
  id: string;
  userId: string;
  orderRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress?: string;
  deliveryNotes?: string;
  items: OrderItemSnapshot[];
  subtotalKes: number;
  deliveryFeeKes: number;
  discountKes: number;
  totalKes: number;
  promoCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  mpesaReference?: string;
  status: OrderStatus;
  rejectionReason?: string;
  pricingSignature?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'completed';

export interface Reservation {
  id: string;
  userId: string;
  bookingRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  date: string;
  timeSlot: string;
  guests: number;
  specialRequests?: string;
  status: ReservationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Promotion {
  id: string;
  code: string;
  title: string;
  description?: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderKes: number;
  expiresAt: string;
  active: boolean;
}

export interface Review {
  id: string;
  userId?: string;
  authorName: string;
  authorRole?: string;
  rating: number;
  comment: string;
  isDemo: boolean;
  createdAt?: unknown;
}

export type GalleryCategory =
  | 'food'
  | 'drinks'
  | 'interior'
  | 'exterior'
  | 'events'
  | 'dining';

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  imageUrl: string;
  caption?: string;
  featured: boolean;
}

export interface OpeningHour {
  day: string;
  open: string;
  close: string;
  closed?: boolean;
}

export interface RestaurantSettings {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  lat: number;
  lng: number;
  deliveryFeeKes: number;
  freeDeliveryThresholdKes: number;
  seatingCapacity: number;
  cancellationHours: number;
  codEnabled: boolean;
  cocEnabled: boolean;
  mpesaEnabled: boolean;
  openingHours: OpeningHour[];
  bookingSlots: string[];
  seeded?: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'account' | 'order' | 'reservation' | 'system';
  referenceId?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  createdAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'new' | 'resolved';
  createdAt?: unknown;
}
