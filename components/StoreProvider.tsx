"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Contacts } from "@/lib/contacts";
import type { Category } from "@/lib/types";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/utils";

export interface StoreSettings {
  contacts: Contacts;
  categories: Pick<Category, "_id" | "name" | "slug">[];
  /** 0 = delivery is never free */
  freeShippingThreshold: number;
}

const StoreContext = createContext<StoreSettings>({
  contacts: { socials: [] },
  categories: [],
  freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
});

/** Store settings loaded once in the layout (on the server), for client components. */
export function StoreProvider({ value, children }: { value: StoreSettings; children: ReactNode }) {
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreSettings {
  return useContext(StoreContext);
}
