// Facebook (Meta) and TikTok pixels for the storefront.
// The pixel ids come from the store's SaaS settings (/api/stores/by-slug).
// The browser sends visits, product views, add-to-cart and checkout; the
// SaaS server sends the Purchase itself at the stage the store chose
// (order, confirmation or delivery). Only when the server cannot (no API
// token) or the store counts purchases at order time does the browser send
// Purchase, with the same event id as the server so the platforms merge them.

export interface PixelConfig {
  metaPixelId?: string;
  tiktokPixelId?: string;
  purchaseStage?: 'order' | 'confirmed' | 'delivered';
  metaServer?: boolean;
  tiktokServer?: boolean;
}

export interface PixelItem {
  id: string;
  name?: string;
  price: number;
  quantity: number;
}

type Fn = (...args: unknown[]) => void;
type PixelWindow = Window & { fbq?: Fn & Record<string, unknown>; _fbq?: unknown; ttq?: unknown[] & Record<string, unknown> };

let config: PixelConfig | null = null;
let currency = 'DZD';
const CLICK_ID_DAYS = 90;

function win(): PixelWindow | null {
  return typeof window === 'undefined' ? null : (window as PixelWindow);
}

function getCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[.$?*|{}()[\]\\/+^]/g, '\\$&') + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : '';
}

function setCookie(name: string, value: string, days: number) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

// Keeps the ad click ids from the landing URL (fbclid, ttclid): the order is
// often placed several pages later, when they are no longer in the URL.
function captureClickIds() {
  const params = new URLSearchParams(window.location.search);
  const fbclid = params.get('fbclid');
  if (fbclid && !getCookie('_fbc')) setCookie('_fbc', `fb.1.${Date.now()}.${fbclid}`, CLICK_ID_DAYS);
  const ttclid = params.get('ttclid');
  if (ttclid) setCookie('px_ttclid', ttclid, CLICK_ID_DAYS);
}

function loadMeta(pixelId: string) {
  const w = win()!;
  if (w.fbq) return;
  /* eslint-disable */
  const n: any = (w.fbq = function (...args: unknown[]) {
    n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args);
  } as any);
  if (!w._fbq) w._fbq = n;
  n.push = n;
  n.loaded = true;
  n.version = '2.0';
  n.queue = [];
  /* eslint-enable */
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(s);
  w.fbq!('init', pixelId);
}

function loadTikTok(pixelId: string) {
  const w = win()!;
  if (w.ttq) return;
  /* eslint-disable */
  const ttq: any = (w.ttq = [] as any);
  ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie'];
  ttq.setAndDefer = function (t: any, e: string) {
    t[e] = function (...args: unknown[]) {
      t.push([e, ...args]);
    };
  };
  for (const m of ttq.methods) ttq.setAndDefer(ttq, m);
  ttq.instance = function (t: string) {
    const e = ttq._i[t] || [];
    for (const m of ttq.methods) ttq.setAndDefer(e, m);
    return e;
  };
  ttq.load = function (e: string, n?: any) {
    const r = 'https://analytics.tiktok.com/i18n/pixel/events.js';
    ttq._i = ttq._i || {};
    ttq._i[e] = [];
    ttq._i[e]._u = r;
    ttq._t = ttq._t || {};
    ttq._t[e] = +new Date();
    ttq._o = ttq._o || {};
    ttq._o[e] = n || {};
    const s = document.createElement('script');
    s.type = 'text/javascript';
    s.async = true;
    s.src = `${r}?sdkid=${e}&lib=ttq`;
    document.head.appendChild(s);
  };
  /* eslint-enable */
  ttq.load(pixelId);
}

const meta = (...args: unknown[]) => config?.metaPixelId && win()?.fbq?.(...args);
const tiktok = (method: string, ...args: unknown[]) => {
  const ttq = win()?.ttq as Record<string, Fn> | undefined;
  if (config?.tiktokPixelId && ttq && typeof ttq[method] === 'function') ttq[method](...args);
};

const randomId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

function metaParams(items: PixelItem[]) {
  return {
    content_type: 'product',
    content_ids: items.map((i) => i.id),
    contents: items.map((i) => ({ id: i.id, quantity: i.quantity, item_price: i.price })),
    num_items: items.reduce((n, i) => n + i.quantity, 0),
    value: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    currency,
  };
}

function tiktokParams(items: PixelItem[]) {
  return {
    content_type: 'product',
    contents: items.map((i) => ({ content_id: i.id, content_name: i.name, quantity: i.quantity, price: i.price })),
    value: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    currency,
  };
}

/** Loads the store's pixels once. Safe to call on every render. */
export function initPixels(cfg: PixelConfig | null | undefined, storeCurrency = 'DZD') {
  if (!win() || config) return;
  captureClickIds();
  if (!cfg || (!cfg.metaPixelId && !cfg.tiktokPixelId)) return;
  config = cfg;
  currency = storeCurrency || 'DZD';
  if (cfg.metaPixelId) loadMeta(cfg.metaPixelId);
  if (cfg.tiktokPixelId) loadTikTok(cfg.tiktokPixelId);
}

export function trackPageView() {
  meta('track', 'PageView');
  tiktok('page');
}

export function trackViewContent(item: PixelItem) {
  meta('track', 'ViewContent', { ...metaParams([item]), content_name: item.name }, { eventID: randomId() });
  tiktok('track', 'ViewContent', tiktokParams([item]), { event_id: randomId() });
}

export function trackAddToCart(item: PixelItem) {
  meta('track', 'AddToCart', { ...metaParams([item]), content_name: item.name }, { eventID: randomId() });
  tiktok('track', 'AddToCart', tiktokParams([item]), { event_id: randomId() });
}

export function trackInitiateCheckout(items: PixelItem[]) {
  if (items.length === 0) return;
  meta('track', 'InitiateCheckout', metaParams(items), { eventID: randomId() });
  tiktok('track', 'InitiateCheckout', tiktokParams(items), { event_id: randomId() });
}

/** Call after the order is created. Sends Purchase from the browser only when the server will not. */
export function trackPurchase(orderId: string, total: number, items: PixelItem[]) {
  if (!config) return;
  const eventId = `order_${orderId}`; // same id as the server event
  const atOrder = config.purchaseStage === 'order';
  if (atOrder || !config.metaServer) {
    meta('track', 'Purchase', { ...metaParams(items), value: total }, { eventID: eventId });
  }
  if (atOrder || !config.tiktokServer) {
    tiktok('track', 'CompletePayment', { ...tiktokParams(items), value: total }, { event_id: eventId });
  }
}

/** Browser identifiers to send with the order, so the server's Purchase matches the ad click. */
export function getTrackingData() {
  if (!win()) return {};
  return {
    fbp: getCookie('_fbp') || undefined,
    fbc: getCookie('_fbc') || undefined,
    ttp: getCookie('_ttp') || undefined,
    ttclid: getCookie('px_ttclid') || undefined,
    url: window.location.href,
  };
}
