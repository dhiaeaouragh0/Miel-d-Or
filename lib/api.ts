import type {
  Category,
  CreateOrderPayload,
  Order,
  Product,
  ProductsResponse,
  ReviewPage,
  ShippingWilaya,
  StoreInfo,
} from "./types";
import type { CartItem, Quote } from "./pricing";

const PUBLIC_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "https://saas.dhiae.space";
/**
 * The site and the SaaS run on the same machine. On the server the pages read it
 * directly (API_INTERNAL_URL), so they keep working when the internet address changes.
 */
const onServer = typeof window === "undefined";
const API_BASE = (onServer && process.env.API_INTERNAL_URL) || PUBLIC_BASE;
/** Slug of this storefront's store inside the multi-tenant SaaS backend. */
export const STORE = process.env.NEXT_PUBLIC_STORE_SLUG || "miel-dor";

export class ApiError extends Error {
  status: number;
  /** "PRICE_CHANGED" (with the new `quote`) or "STOCK" for a refused order. */
  code?: string;
  quote?: Quote;
  constructor(message: string, status: number, body?: { code?: string; quote?: Quote }) {
    super(message);
    this.status = status;
    this.code = body?.code;
    this.quote = body?.quote;
  }
}

async function request<T>(path: string, init?: RequestInit & { revalidate?: number }): Promise<T> {
  const { revalidate, ...rest } = init ?? {};
  const res = await fetch(`${API_BASE}/api${path}`, {
    ...rest,
    headers: { "Content-Type": "application/json", ...(rest.headers ?? {}) },
    ...(revalidate !== undefined ? { next: { revalidate } } : {}),
    ...(onServer ? { signal: AbortSignal.timeout(8000) } : {}),
  });

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    // no JSON body
  }

  if (!res.ok) {
    const message = (body as { message?: string } | undefined)?.message || `Erreur API (${res.status})`;
    throw new ApiError(message, res.status, body as { code?: string; quote?: Quote } | undefined);
  }
  return body as T;
}

const store = `store=${encodeURIComponent(STORE)}`;

/** What customers wrote about a product, newest first. */
export function getReviews(productId: string, page = 1) {
  return request<ReviewPage>(`/reviews?${store}&product=${productId}&page=${page}&limit=6`, onServer ? { revalidate: 60 } : undefined);
}

export type ProductSort = "newest" | "price_asc" | "price_desc";

export function getProducts(params: {
  page?: number;
  limit?: number;
  sort?: ProductSort;
  category?: string; // id or slug
  search?: string;
  featured?: boolean;
} = {}) {
  const qs = new URLSearchParams({ store: STORE });
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.sort) qs.set("sort", params.sort);
  if (params.category) qs.set("category", params.category);
  if (params.search) qs.set("search", params.search);
  if (params.featured) qs.set("isFeatured", "true");
  return request<ProductsResponse>(`/products?${qs}`, { revalidate: 60 });
}

export function getProductById(id: string) {
  return request<Product>(`/products/${encodeURIComponent(id)}?${store}`, { revalidate: 60 });
}

/**
 * Product pages use the slug in the URL. The SaaS has no slug endpoint, so the
 * product is found with ?search= (which also matches slugs) and an exact match.
 * An id in the URL is accepted too.
 */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  const { products } = await getProducts({ search: slug, limit: 50 });
  const found = products.find((p) => p.slug === slug);
  if (found) return found;
  if (/^[0-9a-f]{24}$/i.test(slug)) {
    try {
      return await getProductById(slug);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }
  return null;
}

/** Active categories, in the order set in the admin panel. */
export async function getCategories(): Promise<Category[]> {
  const cats = await request<Category[]>(`/categories?${store}`, { revalidate: 300 });
  return cats
    .filter((c) => c.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

/** Public store settings: contacts, free-shipping threshold, pixels. */
export function getStoreInfo() {
  return request<StoreInfo>(`/stores/by-slug/${encodeURIComponent(STORE)}`, { revalidate: 300 });
}

export async function getWilayas() {
  const list = await request<ShippingWilaya[]>(`/shipping-wilayas?${store}`, { revalidate: 3600 });
  return list.slice().sort((a, b) => a.numero - b.numero);
}

/** Today's prices, offers, stock and total for a cart. */
export function getQuote(items: CartItem[]) {
  return request<Quote>(`/orders/quote`, {
    method: "POST",
    body: JSON.stringify({ store: STORE, items: items.map(({ productId, variantSku, quantity }) => ({ productId, variantSku, quantity })) }),
    cache: "no-store",
  });
}

/** POST /api/orders answers { message, order } (also for a detected double submit). */
export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const body = await request<{ order?: Order } & Partial<Order>>(`/orders`, {
    method: "POST",
    body: JSON.stringify({ ...payload, store: STORE }),
    cache: "no-store",
  });
  return (body.order ?? body) as Order;
}
