"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { useCart, useFreshCart } from "@/context/CartContext";
import { JarIcon } from "@/components/JarIcon";
import { LineImage, Stepper, useLineName } from "@/components/LineParts";
import { CartChanged, LineOffer, LineTotal } from "@/components/Offers";
import { PageTop } from "@/components/PageTop";
import { Price } from "@/components/Price";
import { useStore } from "@/components/StoreProvider";

export default function PanierPage() {
  const t = useTranslations("Cart");
  const { lines, subtotal: total, hydrated, changed, removeLine, updateQuantity } = useCart();
  useFreshCart();
  const { freeShippingThreshold } = useStore();
  const label = useLineName();
  const remaining = freeShippingThreshold - total;

  if (!hydrated) return <PageTop title={t("title")} small fill><p>{t("loading")}</p></PageTop>;

  if (lines.length === 0) {
    return (
      <PageTop title={t("empty")} fill>
        <p>{t("emptyDesc")}</p>
        <Link href="/boutique" className="btn-ink mt-7">
          {t("viewShop")}
        </Link>
      </PageTop>
    );
  }

  return (
    <>
      <PageTop title={t("title")} small />
      <div className="mx-auto grid max-w-[1440px] items-start gap-10 px-5 pb-24 lg:grid-cols-[1.6fr_1fr] lg:gap-24 lg:px-12 lg:pb-36">
        <div>
        {changed && <CartChanged className="mb-6" />}
        <ul className="divide-y-2 divide-ink/15">
          {lines.map((line) => (
            <li key={`${line.productId}:${line.variantSku}`} className="flex gap-4 py-5 first:pt-0 sm:gap-6">
              <LineImage line={line} size={104} />
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link href={`/produit/${line.slug}`} className="text-xl font-semibold leading-tight hover:underline">
                      {label.name(line)}
                    </Link>
                    {line.variantLabel && <p className="text-ink-soft">{label.size(line)}</p>}
                  </div>
                  <LineTotal line={line} className="text-lg font-semibold" />
                </div>
                <LineOffer line={line} onQuantity={(n) => updateQuantity(line, n)} />
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Stepper value={line.quantity} max={line.stock} onChange={(n) => updateQuantity(line, n)} />
                  <button type="button" onClick={() => removeLine(line)} className="link min-h-[44px]" aria-label={t("removeNamed", { name: label.name(line) })}>
                    {t("remove")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        </div>

        <aside className="rounded-tile bg-honey p-6 sm:p-8 lg:sticky lg:top-24">
          <div className="flex items-end justify-between gap-4">
            <span className="text-lg font-semibold">{t("total")}</span>
            <Price value={total} className="display text-5xl" />
          </div>
          <p className="mt-1">{t("withoutDelivery")}</p>
          {freeShippingThreshold > 0 && (
            <div className="mt-6 flex items-center gap-4">
              <JarIcon level={total / freeShippingThreshold} className="h-16 w-16 shrink-0" />
              <p className="leading-snug">
                {remaining > 0 ? t.rich("freeShippingHint", { price: () => <Price value={remaining} className="font-semibold" /> }) : t("freeShippingReached")}
              </p>
            </div>
          )}
          <Link href="/commander" className="btn-ink mt-7 w-full">
            {t("checkout")}
          </Link>
          <Link href="/boutique" className="link mt-4 block text-center">
            {t("continueShopping")}
          </Link>
        </aside>
      </div>
    </>
  );
}
