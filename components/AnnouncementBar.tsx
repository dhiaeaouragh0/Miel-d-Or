"use client";

import { useTranslations } from "next-intl";
import { useStore } from "./StoreProvider";
import { formatPrice } from "@/lib/utils";

export function AnnouncementBar() {
  const t = useTranslations("Announcement");
  const { freeShippingThreshold } = useStore();
  const items = [
    freeShippingThreshold > 0 ? t("shipping", { threshold: formatPrice(freeShippingThreshold) }) : t("cod"),
    t("natural"),
    t("rating"),
  ];
  return (
    <div className="bg-gold text-white text-sm">
      <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-center gap-x-8 gap-y-1 text-center">
        {items.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>
    </div>
  );
}
