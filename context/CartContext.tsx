"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import { getQuote } from "@/lib/api";
import { applyQuote, priceCart, type CartItem, type Priced, type Quote } from "@/lib/pricing";

export interface CartLine extends CartItem {
  slug: string;
  name: string;
  image?: string;
  variantLabel: string;
  /** Arabic name, when the product has one. */
  nameAr?: string;
}

interface CartContextValue {
  /** With the `discount` and `lineTotal` of each line. */
  lines: Priced<CartLine>[];
  subtotal: number;
  hydrated: boolean;
  /** A price went up or a honey sold out since it was added. */
  changed: boolean;
  addLine: (line: CartLine) => void;
  removeLine: (line: CartItem) => void;
  updateQuantity: (line: CartItem, quantity: number) => void;
  clear: () => void;
  /** Today's prices, offers and stock. True when the customer has something new to read. */
  refresh: (force?: boolean) => Promise<boolean>;
  takeQuote: (quote: Quote) => boolean;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
// v2: lines now hold SaaS product ids; carts saved by the old site are dropped.
const STORAGE_KEY = "mieldor_cart_v2";
const FRESH_MS = 30_000; // the same cart is not checked again before that

const same = (a: CartItem, b: CartItem) => a.productId === b.productId && a.variantSku === b.variantSku;

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [changed, setChanged] = useState(false);
  const current = useRef(items);
  current.current = items;
  const checked = useRef({ cart: "", at: 0 });

  useEffect(() => {
    try {
      window.localStorage.removeItem("mieldor_cart");
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // ignore corrupt or blocked storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage full or blocked: the cart still works for this visit
    }
  }, [items, hydrated]);

  const takeQuote = useCallback((quote: Quote) => {
    const worse = applyQuote(current.current, quote).changed;
    setItems((prev) => applyQuote(prev, quote).items);
    if (worse) setChanged(true);
    return worse;
  }, []);

  // A failure changes nothing: the SaaS checks everything again with the order.
  const refresh = useCallback(
    async (force = false) => {
      const list = current.current;
      const cart = list.map((l) => `${l.productId}|${l.variantSku}x${l.quantity}`).join();
      if (!cart || (!force && checked.current.cart === cart && Date.now() - checked.current.at < FRESH_MS)) return false;
      checked.current = { cart, at: Date.now() };
      try {
        return takeQuote(await getQuote(list));
      } catch {
        return false;
      }
    },
    [takeQuote]
  );

  function addLine(line: CartLine) {
    setChanged(false);
    setItems((prev) =>
      prev.some((l) => same(l, line))
        ? prev.map((l) => (same(l, line) ? { ...line, quantity: Math.min(l.quantity + line.quantity, line.stock) } : l))
        : [...prev, line]
    );
  }

  function removeLine(line: CartItem) {
    setChanged(false);
    setItems((prev) => prev.filter((l) => !same(l, line)));
  }

  function updateQuantity(line: CartItem, quantity: number) {
    setChanged(false);
    setItems((prev) => prev.map((l) => (same(l, line) ? { ...l, quantity: Math.max(1, Math.min(quantity, l.stock)) } : l)));
  }

  const lines = useMemo(() => priceCart(items), [items]);
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);

  return (
    <CartContext.Provider
      value={{ lines, subtotal, hydrated, changed, addLine, removeLine, updateQuantity, clear: () => setItems([]), refresh, takeQuote }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

/** Pages that show the cart bring it up to date when they open. */
export function useFreshCart() {
  const { hydrated, refresh } = useCart();
  useEffect(() => {
    if (hydrated) refresh();
  }, [hydrated, refresh]);
}
