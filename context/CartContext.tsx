"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  image?: string;
  variantSku: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  stock: number;
  /** Arabic name, when the product has one. */
  nameAr?: string;
}

interface CartContextValue {
  lines: CartLine[];
  hydrated: boolean;
  addLine: (line: CartLine) => void;
  removeLine: (productId: string, variantSku: string) => void;
  updateQuantity: (productId: string, variantSku: string, quantity: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
// v2: lines now hold SaaS product ids; carts saved by the old site are dropped.
const STORAGE_KEY = "mieldor_cart_v2";

const same = (l: CartLine, productId: string, sku: string) => l.productId === productId && l.variantSku === sku;

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.removeItem("mieldor_cart");
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch {
      // ignore corrupt or blocked storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // storage full or blocked: the cart still works for this visit
    }
  }, [lines, hydrated]);

  function addLine(line: CartLine) {
    setLines((prev) => {
      const existing = prev.find((l) => same(l, line.productId, line.variantSku));
      if (existing) {
        return prev.map((l) =>
          same(l, line.productId, line.variantSku)
            ? { ...l, stock: line.stock, unitPrice: line.unitPrice, quantity: Math.min(l.quantity + line.quantity, line.stock) }
            : l
        );
      }
      return [...prev, line];
    });
  }

  function removeLine(productId: string, variantSku: string) {
    setLines((prev) => prev.filter((l) => !same(l, productId, variantSku)));
  }

  function updateQuantity(productId: string, variantSku: string, quantity: number) {
    setLines((prev) =>
      prev.map((l) =>
        same(l, productId, variantSku) ? { ...l, quantity: Math.max(1, Math.min(quantity, l.stock)) } : l
      )
    );
  }

  function clear() {
    setLines([]);
  }

  return (
    <CartContext.Provider value={{ lines, hydrated, addLine, removeLine, updateQuantity, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
