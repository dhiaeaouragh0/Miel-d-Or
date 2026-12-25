// Promotions and quantity offers. offerCost and priceLines are the same as in
// backend-saas/src/services/pricing.js, which has the last word on every order.
// Same file in miska and miel2.

export interface Promo {
  price: number;
  percent: number;
  endsAt: string | null;
}

/** "2 pour 4 500 DA". With `mix`, every variant of the product counts together. */
export interface Offer {
  quantity: number;
  price: number;
  mix: boolean;
}

export interface CartItem {
  productId: string;
  variantSku: string;
  unitPrice: number;
  quantity: number;
  stock: number;
  compareAtPrice?: number | null;
  offers?: Offer[];
  /** Sold out or removed since it was added: shown, but not counted. */
  soldOut?: boolean;
}

export type Priced<T> = T & { discount: number; lineTotal: number };

/** Answer of POST /api/orders/quote, also sent with a PRICE_CHANGED refusal. */
export interface Quote {
  lines: {
    productId: string;
    variantSku: string;
    available: boolean;
    stock: number;
    unitPrice: number;
    compareAtPrice: number | null;
    offers: Offer[];
  }[];
  subtotal: number;
  shippingFee: number | null;
  total: number | null;
}

/** Cheapest way to buy `quantity` pieces: single pieces and "2 pour 4 500 DA" lots. */
export function offerCost(quantity: number, unitPrice: number, offers: Offer[] = []): number {
  const cost = [0];
  for (let n = 1; n <= quantity; n++) {
    cost[n] = cost[n - 1] + unitPrice;
    for (const o of offers) if (o.quantity <= n) cost[n] = Math.min(cost[n], cost[n - o.quantity] + o.price);
  }
  return cost[quantity];
}

/** Adds `discount` (from the offers) and `lineTotal` to each line. */
export function priceLines<T extends CartItem>(lines: T[]): Priced<T>[] {
  const pools = new Map<string, number[]>();
  lines.forEach((line, i) => {
    const mix = (line.offers || []).some((o) => o.mix);
    const key = `${line.productId}|${mix ? '' : line.variantSku}|${line.unitPrice}`;
    pools.set(key, [...(pools.get(key) || []), i]);
  });
  const out = lines.map((l) => ({ ...l, discount: 0, lineTotal: l.unitPrice * l.quantity }));
  pools.forEach((pool) => {
    const { unitPrice, offers } = out[pool[0]];
    if (!offers?.length) return;
    const quantity = pool.reduce((sum, i) => sum + out[i].quantity, 0);
    const saved = quantity * unitPrice - offerCost(quantity, unitPrice, offers);
    let left = saved;
    pool.forEach((i, k) => {
      const part = k === pool.length - 1 ? left : Math.floor((saved * out[i].quantity) / quantity);
      left -= part;
      out[i].discount = part;
      out[i].lineTotal -= part;
    });
  });
  return out;
}

/** Price of a SaaS variant today. `variant.price` is always the normal price. */
export function priceToday(variant: { price: number; promo?: Promo | null; offers?: Offer[] }) {
  const promo = variant.promo && !(variant.promo.endsAt && Date.parse(variant.promo.endsAt) <= Date.now()) ? variant.promo : null;
  return {
    unitPrice: promo ? promo.price : variant.price,
    compareAtPrice: promo ? variant.price : null,
    percent: promo ? promo.percent : null,
    endsAt: promo ? promo.endsAt : null,
    offers: variant.offers ?? [],
  };
}

const keyOf = (l: { productId: string; variantSku: string }) => `${l.productId}|${l.variantSku}`;

/** The cart with its totals. Sold-out lines stay visible but are not counted. */
export function priceCart<T extends CartItem>(items: T[]): Priced<T>[] {
  const sellable = new Map(priceLines(items.filter((i) => !i.soldOut)).map((l) => [keyOf(l), l]));
  return items.map((i) => sellable.get(keyOf(i)) ?? { ...i, discount: 0, lineTotal: 0 });
}

export const cartTotal = (items: CartItem[]) => priceCart(items).reduce((sum, l) => sum + l.lineTotal, 0);

/**
 * Brings the cart up to date with the SaaS. `changed`: something got worse for
 * the customer (higher price, less stock), who has to be told.
 */
export function applyQuote<T extends CartItem>(items: T[], quote: Pick<Quote, 'lines'>): { items: T[]; changed: boolean } {
  const lines = new Map(quote.lines.map((l) => [keyOf(l), l]));
  let changed = false;
  const updated = items.map((item) => {
    const l = lines.get(keyOf(item));
    if (!l) return item;
    if (!l.available) {
      if (!item.soldOut) changed = true;
      return { ...item, soldOut: true };
    }
    return { ...item, soldOut: false, unitPrice: l.unitPrice, compareAtPrice: l.compareAtPrice, offers: l.offers, stock: l.stock };
  });
  if (cartTotal(updated) > cartTotal(items)) changed = true;
  const next = updated.map((item) => {
    if (item.soldOut || item.quantity <= item.stock) return item;
    changed = true;
    return { ...item, quantity: item.stock };
  });
  return { items: next, changed };
}

/** Only one piece missing for a "2 pour 4 500 DA": the offer to suggest, or null. */
export function nearOffer(line: Priced<CartItem>): Offer | null {
  const offer = line.offers?.[0];
  if (line.soldOut || line.discount || !offer) return null;
  return offer.quantity === line.quantity + 1 && offer.quantity <= line.stock ? offer : null;
}

const MONTHS: Record<string, string[]> = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  ar: ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
};

/** "5 janvier", the day in Algeria (UTC+1 all year); same text on the server and in every browser. */
export function dayMonth(date: string, locale: string): string {
  const d = new Date(Date.parse(date) + 3_600_000);
  return `${d.getUTCDate()} ${(MONTHS[locale] ?? MONTHS.fr)[d.getUTCMonth()]}`;
}
