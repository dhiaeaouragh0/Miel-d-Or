import type { Product, ProductVariant } from "./types";

export function formatPrice(value: number): string {
  return `${Math.round(value).toLocaleString("fr-FR")} DA`;
}

/** Lowest price among in-stock variants (then all variants, then basePrice). */
export function minPrice(product: Pick<Product, "basePrice" | "variants">): number {
  const variants = product.variants ?? [];
  const inStock = variants.filter((v) => v.stock > 0);
  const pool = inStock.length ? inStock : variants;
  return pool.length ? Math.min(...pool.map((v) => v.price)) : product.basePrice;
}

export function priceRange(
  product: Pick<Product, "basePrice" | "variants">,
  fromLabel = "À partir de"
) {
  const prices = (product.variants ?? []).map((v) => v.price);
  if (prices.length === 0) return formatPrice(product.basePrice);
  const min = minPrice(product);
  if (Math.min(...prices) === Math.max(...prices)) return formatPrice(min);
  return `${fromLabel} ${formatPrice(min)}`;
}

export function isInStock(product: Pick<Product, "variants">): boolean {
  return (product.variants ?? []).some((v) => v.stock > 0);
}

// Algerian mobile numbers: 05/06/07 + 8 digits, or +213 5/6/7 + 8 digits.
export const algerianPhoneRegex = /^(?:\+213|0)[5-7]\d{8}$/;

/** "05 51-23.45 67" -> "0551234567", so spaced numbers validate and are sent clean. */
export function normalizePhone(input: string): string {
  return input.replace(/[\s.\-()]/g, "");
}

/** Fallback only: the real value is the store's freeShippingThreshold (webdz → Paramètres → Livraison). */
export const FREE_SHIPPING_THRESHOLD = 30000;

/**
 * Photos to show for a product + selected variant:
 *   1. the variant's own images
 *   2. another variant with the same first option (e.g. same honey, other size)
 *   3. any variant that has images
 *   4. the product's general images
 */
export function getDisplayImages(
  product: Pick<Product, "images" | "variants" | "optionTypes">,
  variant?: ProductVariant | null
): string[] {
  if (variant?.images?.length) return variant.images;

  const first = product.optionTypes?.[0]?.name;
  if (variant && first && variant.attributes?.[first]) {
    const same = product.variants.find(
      (v) => v.sku !== variant.sku && v.attributes?.[first] === variant.attributes[first] && v.images?.length
    );
    if (same) return same.images;
  }

  const any = product.variants?.find((v) => v.images?.length)?.images;
  if (product.images?.length) return product.images;
  return any ?? [];
}

/** First photo for cards and thumbnails. */
export function productImage(product: Pick<Product, "images" | "variants" | "optionTypes">): string | undefined {
  return product.images?.[0] ?? product.variants?.find((v) => v.images?.length)?.images[0];
}

/** "Variante" text such as "500 g / Montagne", using option order. */
export function variantLabel(product: Pick<Product, "optionTypes">, variant: ProductVariant): string {
  const names = product.optionTypes?.map((o) => o.name) ?? Object.keys(variant.attributes ?? {});
  return names
    .map((n) => variant.attributes?.[n])
    .filter(Boolean)
    .join(" / ");
}
