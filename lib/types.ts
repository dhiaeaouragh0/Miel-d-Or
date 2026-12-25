// Types of the multi-tenant SaaS backend (https://saas.dhiae.space) as seen
// by the Miel d'Or storefront. Every public call is scoped by ?store=miel-dor
// (see lib/api.ts).

import type { Offer, Promo } from "./pricing";

export interface OptionType {
  name: string; // machine key, matches the keys of variant.attributes
  displayName?: string; // label shown to customers (falls back to name)
  values: string[];
  swatches?: Record<string, string>;
}

export interface ProductVariant {
  sku: string; // unique per product; there is no variant _id
  attributes: Record<string, string>;
  price: number; // normal price; what the customer pays today is in priceToday()
  promo?: Promo | null;
  offers?: Offer[];
  stock: number;
  images: string[];
  isDefault?: boolean;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  isActive?: boolean;
  sortOrder?: number;
}

/** Note of a product, from real reviews only (null: nobody gave one yet). */
export interface Rating {
  average: number;
  count: number;
}

/** A review written by a customer after delivery (GET /api/reviews). */
export interface Review {
  _id: string;
  rating: number;
  text: string;
  name: string;
  wilaya: string;
  createdAt: string;
  reply: { text: string } | null;
}

export interface ReviewPage {
  reviews: Review[];
  page: number;
  totalPages: number;
  total: number;
}

export interface Product {
  _id: string;
  slug: string;
  name: string;
  brand?: string;
  description?: string;
  basePrice: number;
  images?: string[];
  tags?: string[];
  isFeatured?: boolean;
  category?: Pick<Category, "_id" | "name" | "slug"> | string | null;
  optionTypes?: OptionType[];
  variants: ProductVariant[];
  rating?: Rating | null;
  createdAt?: string;
}

export interface Pagination {
  currentPage: number;
  totalPages: number;
  totalProducts: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  limit: number;
}

export interface ProductsResponse {
  products: Product[];
  pagination: Pagination;
}

/** Delivery price for one wilaya (GET /api/shipping-wilayas). */
export interface ShippingWilaya {
  _id: string;
  numero: number;
  nom: string;
  prixDomicile: number;
  prixAgence: number;
}

/** Public store settings (GET /api/stores/by-slug/:slug). */
export interface StoreInfo {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  currency?: string;
  phone?: string;
  whatsapp?: string;
  publicEmail?: string;
  address?: string;
  description?: string;
  socialLinks?: { instagram?: string; facebook?: string; tiktok?: string };
  /** Order subtotal from which delivery is free; 0 = never free. */
  freeShippingThreshold?: number;
  pixels?: import("./pixels").PixelConfig;
}

export type DeliveryType = "domicile" | "agence";

export interface OrderItemInput {
  productId: string;
  variantSku: string;
  quantity: number;
}

/** Body of POST /api/orders (the store slug is added by createOrder). */
export interface CreateOrderPayload {
  items: OrderItemInput[];
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  wilaya: string; // `nom` of the chosen ShippingWilaya
  deliveryType: DeliveryType;
  address: string; // required for "domicile" only
  note?: string;
  /** Browser ids for the ad platforms (see lib/pixels.ts getTrackingData) */
  tracking?: Record<string, string | undefined>;
  /** Total shown to the customer: a higher one is refused (PRICE_CHANGED) instead of charged. */
  expectedTotal?: number;
}

export interface OrderItem {
  product: string; // plain id, not populated
  variantSku: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  _id: string;
  items: OrderItem[];
  shippingFee: number;
  totalPrice: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  wilaya: string;
  deliveryType: DeliveryType;
  address: string;
  note?: string;
  status: string;
  createdAt: string;
}
