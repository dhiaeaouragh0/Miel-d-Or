"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/routing";
import type { Product, ProductVariant } from "@/lib/types";
import { getDisplayImages, isSiteImage, variantLabel } from "@/lib/utils";
import { DEFAULT_BG, honeyOf, localText, productName, sizeLabel, tagValue } from "@/lib/honeys";
import { trackAddToCart, trackViewContent } from "@/lib/pixels";
import { dayMonth, offerCost, priceToday } from "@/lib/pricing";
import { useCart } from "@/context/CartContext";
import { Drip } from "./Drip";
import { HoneyScene } from "./HoneyScene";
import { OfferPicker } from "./Offers";
import { Price } from "./Price";
import { RatingLink } from "./Reviews";
import { pourInto } from "./pour";

function findVariant(variants: ProductVariant[], selection: Record<string, string>) {
  return variants.find((v) => Object.entries(selection).every(([key, value]) => v.attributes?.[key] === value));
}

/** "250 g" -> 250, "1 kg" -> 1000: used to show the jar bigger or smaller. */
function grams(value: string): number | null {
  const m = value.replace(",", ".").match(/^([\d.]+)\s*(kg|g)$/i);
  return m ? Number(m[1]) * (m[2].toLowerCase() === "kg" ? 1000 : 1) : null;
}

export function ProductOptions({ product }: { product: Product }) {
  const t = useTranslations("ProductPage");
  const to = useTranslations("Offers");
  const locale = useLocale();
  const l = locale === "ar" ? "ar" : "fr";
  const router = useRouter();
  const { addLine } = useCart();
  const optionTypes = product.optionTypes ?? [];
  const honey = honeyOf(product);
  const name = productName(product, locale);

  // Start on the first value that has stock, so the page opens on something orderable.
  const [selection, setSelection] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    const preferred = product.variants.find((v) => v.isDefault && v.stock > 0) ?? product.variants.find((v) => v.stock > 0);
    optionTypes.forEach((opt) => {
      const value = preferred?.attributes?.[opt.name] ?? opt.values[0];
      if (value) initial[opt.name] = value;
    });
    return initial;
  });
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [added, setAdded] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const buttons = useRef<HTMLDivElement>(null);
  const [passed, setPassed] = useState(false); // the order buttons have scrolled away (phones)

  // No fallback to another variant: a combination that does not exist cannot be ordered.
  const selectedVariant = useMemo(() => findVariant(product.variants, selection), [product.variants, selection]);

  useEffect(() => {
    setActiveImage(0);
    setQuantity(1);
  }, [selectedVariant?.sku]);

  useEffect(() => {
    if (!buttons.current) return;
    const io = new IntersectionObserver(([e]) => setPassed(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(buttons.current);
    return () => io.disconnect();
  }, []);

  // Pixels: product viewed
  useEffect(() => {
    trackViewContent({ id: product._id, name: product.name, price: product.basePrice, quantity: 1 });
  }, [product._id, product.name, product.basePrice]);

  const images = getDisplayImages(product, selectedVariant);
  const drawn = honey && (!images[0] || isSiteImage(images[0]));
  const inStock = (selectedVariant?.stock ?? 0) > 0;
  const { unitPrice, compareAtPrice, percent, endsAt, offers } = priceToday(selectedVariant ?? { price: product.basePrice });
  const total = offerCost(quantity, unitPrice, offers);
  const normal = (compareAtPrice ?? unitPrice) * quantity;
  const size = Object.values(selection).map(grams).find((g) => g !== null) ?? null;
  const zoom = size === null || !honey?.plants ? 1 : size <= 250 ? 0.8 : size <= 500 ? 0.9 : 1;

  function isValueAvailable(optionName: string, value: string) {
    const variant = findVariant(product.variants, { ...selection, [optionName]: value });
    return Boolean(variant && variant.stock > 0);
  }

  function handleAddToCart() {
    if (!selectedVariant) return;
    addLine({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      nameAr: tagValue(product, "nom-ar"),
      image: images[0],
      variantSku: selectedVariant.sku,
      variantLabel: variantLabel(product, selectedVariant),
      unitPrice,
      compareAtPrice,
      offers,
      quantity,
      stock: selectedVariant.stock,
    });
    trackAddToCart({ id: product._id, name: product.name, price: unitPrice, quantity });
    pourInto(addButton.current);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  function handleOrderNow() {
    if (!selectedVariant) return;
    const params = new URLSearchParams({ productId: product._id, variantSku: selectedVariant.sku, quantity: String(quantity) });
    router.push(`/commander?${params.toString()}`);
  }

  const bg = honey?.bg ?? DEFAULT_BG;
  const dark = honey?.dark;
  const fg = dark ? "text-milk" : "text-ink";

  return (
    <div className={fg} data-dark-top={dark || undefined}>
      <div className="relative overflow-hidden" style={{ background: bg }}>
        <div className="mx-auto grid max-w-[1440px] lg:min-h-[max(680px,min(100svh,860px))] lg:grid-cols-[1.25fr_1fr]">
          {drawn ? (
            <div className="stage relative h-[min(96vw,45svh)] lg:h-auto" data-bee={honey.key === "coffret" ? "0.86" : "0.56"} style={{ "--zoom": zoom } as CSSProperties}>
              <div className="stage-in">
                <HoneyScene honey={honey} locale={locale} priority corners={false} />
              </div>
            </div>
          ) : (
            <div className="px-5 pt-[92px] lg:px-12 lg:pb-16 lg:pt-[110px]">
              <div className="relative aspect-square overflow-hidden rounded-tile bg-white">
                {images[activeImage] && (
                  <Image src={images[activeImage]} alt={name} fill sizes="(max-width: 1024px) 100vw, 55vw" className="object-cover" priority />
                )}
              </div>
              {images.length > 1 && (
                <div className="mt-4 flex flex-wrap gap-3">
                  {images.map((img, i) => (
                    <button
                      key={img + i}
                      type="button"
                      onClick={() => setActiveImage(i)}
                      aria-label={t("photo", { n: i + 1 })}
                      aria-pressed={i === activeImage}
                      className={`relative h-16 w-16 overflow-hidden rounded-2xl ${i === activeImage ? "ring-[3px] ring-ink" : ""}`}
                    >
                      <Image src={img} alt="" fill sizes="64px" className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="relative z-10 flex flex-col justify-center px-5 pb-10 pt-4 lg:pb-16 lg:pe-12 lg:ps-0 lg:pt-[110px]">
            {product.brand && <p className="text-lg">{product.brand}</p>}
            <h1 className="display text-5xl sm:text-6xl lg:text-7xl">{name}</h1>
            <RatingLink rating={product.rating} />
            {product.description && (
              <p className="mt-4 max-w-[46ch] whitespace-pre-line text-lg leading-relaxed">{localText(product.description, locale)}</p>
            )}

            {optionTypes.map((opt) => (
              <fieldset key={opt.name} className="mt-7">
                <legend className="mb-2.5 font-semibold">{opt.name === "poids" ? t(opt.values.length > 1 ? "size" : "sizeOne") : opt.displayName || opt.name}</legend>
                <div className="flex flex-wrap gap-2.5">
                  {opt.values.map((value) => {
                    const on = selection[opt.name] === value;
                    const available = isValueAvailable(opt.name, value);
                    return (
                      <button
                        key={value}
                        type="button"
                        disabled={!available}
                        aria-pressed={on}
                        onClick={() => setSelection((s) => ({ ...s, [opt.name]: value }))}
                        className={`min-h-[52px] rounded-full px-6 text-lg font-semibold transition-colors ${
                          on
                            ? dark ? "bg-honey text-ink" : "bg-ink text-milk"
                            : available
                              ? "shadow-[inset_0_0_0_2px_currentColor] hover:bg-ink/10"
                              : "cursor-not-allowed line-through opacity-50 shadow-[inset_0_0_0_2px_currentColor]"
                        }`}
                      >
                        {sizeLabel(value, locale)}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            {inStock && <OfferPicker offers={offers} quantity={quantity} stock={selectedVariant?.stock ?? 0} dark={dark} onPick={setQuantity} />}

            {percent && (
              <p className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
                <bdi dir="ltr" className={`rounded-full px-3 py-1 font-semibold ${dark ? "bg-honey text-ink" : "bg-ink text-milk"}`}>−{percent}&nbsp;%</bdi>
                {endsAt && to("until", { date: dayMonth(endsAt, locale) })}
              </p>
            )}
            <div className={`${percent ? "mt-3" : "mt-7"} flex flex-wrap items-center gap-x-7 gap-y-4`}>
              <p className="display text-5xl lg:text-6xl" aria-live="polite">
                <Price value={total} />
                {normal > total && <s className="ms-3 text-3xl lg:text-4xl"><Price value={normal} /></s>}
              </p>
              <div className="flex items-center rounded-full shadow-[inset_0_0_0_2px_currentColor]" role="group" aria-label={t("quantity")}>
                <button type="button" className="grid h-[52px] w-[52px] place-items-center rounded-full text-2xl disabled:opacity-35" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} aria-label={t("less")}>
                  −
                </button>
                <span className="w-7 text-center text-lg font-semibold tabular-nums" aria-live="polite">{quantity}</span>
                <button type="button" className="grid h-[52px] w-[52px] place-items-center rounded-full text-2xl disabled:opacity-35" onClick={() => setQuantity((q) => Math.min(q + 1, selectedVariant?.stock ?? 1))} disabled={!selectedVariant || quantity >= selectedVariant.stock} aria-label={t("more")}>
                  +
                </button>
              </div>
            </div>
            {!inStock && <p className="mt-3 font-semibold">{selectedVariant ? t("outOfStock") : t("unavailable")}</p>}

            <div ref={buttons} className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={handleOrderNow} disabled={!inStock} className={dark ? "btn bg-honey text-ink hover:bg-milk" : "btn-ink"}>
                {t("orderNow")}
              </button>
              <button ref={addButton} type="button" onClick={handleAddToCart} disabled={!inStock} className={dark ? "btn shadow-[inset_0_0_0_2px_currentColor] hover:bg-milk hover:text-ink" : "btn-line"}>
                {added ? t("added") : t("addToCart")}
              </button>
            </div>
            <p className="mt-4 text-base">{t("cod")}</p>
            <span role="status" className="sr-only">{added ? t("added") : ""}</span>
          </div>
        </div>
      </div>
      <Drip colour={bg} />

      {passed && inStock && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 bg-white px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 text-ink shadow-[0_-1px_0_rgb(43_21_5/0.2)] lg:hidden">
          <p className="leading-tight">
            <span className="block text-sm">{Object.values(selection).map((v) => sizeLabel(v, locale)).join(", ")}</span>
            <Price value={total} className="text-lg font-semibold" />
            {normal > total && <s className="ms-2 text-sm"><Price value={normal} /></s>}
          </p>
          <button type="button" onClick={handleOrderNow} className="btn-ink">
            {t("orderNow")}
          </button>
        </div>
      )}

      {honey?.notes && (
        <dl className="mx-auto grid max-w-[1440px] gap-x-10 gap-y-8 px-5 pb-4 pt-8 text-ink sm:grid-cols-2 lg:grid-cols-4 lg:px-12 lg:pt-12">
          {(["colour", "taste", "texture", "pairing"] as const).map((k) => (
            <div key={k}>
              <dt className="font-semibold text-honey-deep">{t(k)}</dt>
              <dd className="mt-1 text-2xl font-medium leading-snug">{honey.notes![k][l]}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
