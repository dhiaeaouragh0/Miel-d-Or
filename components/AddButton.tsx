"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Product } from "@/lib/types";
import { useCart } from "@/context/CartContext";
import { trackAddToCart } from "@/lib/pixels";
import { priceToday } from "@/lib/pricing";
import { getDisplayImages, variantLabel } from "@/lib/utils";
import { productName, sizeLabel, tagValue } from "@/lib/honeys";
import { pourInto } from "./pour";

/** Round "+" on a tile: puts the usual size in the cart without leaving the page. */
export function AddButton({ product, light = false }: { product: Product; light?: boolean }) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const { addLine } = useCart();
  const [added, setAdded] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const variant = product.variants.find((v) => v.isDefault && v.stock > 0) ?? product.variants.find((v) => v.stock > 0);
  if (!variant) return null;

  const name = productName(product, locale);
  const label = variantLabel(product, variant);
  const { unitPrice, compareAtPrice, offers } = priceToday(variant);

  function add() {
    if (!variant) return;
    addLine({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      nameAr: tagValue(product, "nom-ar"),
      image: getDisplayImages(product, variant)[0],
      variantSku: variant.sku,
      variantLabel: label,
      unitPrice,
      compareAtPrice,
      offers,
      quantity: 1,
      stock: variant.stock,
    });
    trackAddToCart({ id: product._id, name: product.name, price: unitPrice, quantity: 1 });
    pourInto(button.current);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={add}
        aria-label={t("add", { name, size: sizeLabel(label, locale) })}
        className={`relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-full transition-transform duration-200 ease-out hover:scale-105 active:scale-95 ${light ? "bg-honey text-ink" : "bg-ink text-milk"}`}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={added ? "M5 12.5l4.5 4.5L19 7.5" : "M12 5v14M5 12h14"} />
        </svg>
      </button>
      <span role="status" className="sr-only">{added ? t("added", { name }) : ""}</span>
    </>
  );
}
