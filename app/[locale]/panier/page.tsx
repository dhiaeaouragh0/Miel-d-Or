"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Link } from "@/i18n/routing";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/components/StoreProvider";
import { formatPrice } from "@/lib/utils";
import { BeeIcon } from "@/components/Hex";

export default function PanierPage() {
  const t = useTranslations("Cart");
  const { lines, hydrated, removeLine, updateQuantity } = useCart();
  const { freeShippingThreshold } = useStore();
  const total = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const remaining = freeShippingThreshold - total;

  if (!hydrated) {
    return <div className="max-w-4xl mx-auto px-4 py-24 text-center text-espresso/60">…</div>;
  }

  if (lines.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <BeeIcon className="w-10 h-10 text-gold/40 mx-auto mb-4" />
        <h1 className="font-serif text-2xl text-espresso mb-3">{t("empty")}</h1>
        <p className="text-espresso/60 mb-6">{t("emptyDesc")}</p>
        <Link href="/boutique" className="btn-primary inline-block">
          {t("viewShop")}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-14">
      <h1 className="font-serif text-3xl text-espresso mb-8">{t("title")}</h1>

      <div className="space-y-4">
        {lines.map((line) => (
          <div
            key={`${line.productId}:${line.variantSku}`}
            className="flex items-center gap-4 bg-white border border-gold/10 rounded-xl p-4"
          >
            <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gold/5 shrink-0">
              {line.image ? (
                <Image src={line.image} alt={line.name} fill sizes="80px" className="object-cover" />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-gold/40">
                  <BeeIcon className="w-6 h-6" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <Link href={`/produit/${line.slug}`} className="font-serif text-espresso hover:text-gold-dark">
                {line.name}
              </Link>
              {line.variantLabel && <div className="text-xs text-espresso/50">{line.variantLabel}</div>}
              <div className="flex items-center gap-2 mt-2">
                <button
                  onClick={() => updateQuantity(line.productId, line.variantSku, line.quantity - 1)}
                  disabled={line.quantity <= 1}
                  aria-label="-"
                  className="w-6 h-6 border border-gold/30 rounded text-xs disabled:opacity-30"
                >
                  −
                </button>
                <span className="text-sm w-6 text-center">{line.quantity}</span>
                <button
                  onClick={() => updateQuantity(line.productId, line.variantSku, line.quantity + 1)}
                  disabled={line.quantity >= line.stock}
                  aria-label="+"
                  className="w-6 h-6 border border-gold/30 rounded text-xs disabled:opacity-30"
                >
                  +
                </button>
              </div>
            </div>
            <div className="text-end font-medium text-gold-dark whitespace-nowrap">
              {formatPrice(line.unitPrice * line.quantity)}
            </div>
            <button
              onClick={() => removeLine(line.productId, line.variantSku)}
              aria-label={t("remove")}
              className="text-espresso/40 hover:text-red-600"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="mt-8 border-t border-gold/10 pt-6 space-y-4">
        <div className="flex justify-between items-center">
          <span className="font-medium text-espresso">{t("totalEstimate")}</span>
          <span className="font-serif text-xl text-gold-dark">{formatPrice(total)}</span>
        </div>
        {freeShippingThreshold > 0 && (
          <p className="text-sm text-espresso/60">
            {remaining > 0
              ? t("freeShippingHint", { remaining: formatPrice(remaining) })
              : t("freeShippingReached")}
          </p>
        )}
        <div className="flex flex-wrap gap-3 justify-end">
          <Link href="/boutique" className="btn-outline">
            {t("continueShopping")}
          </Link>
          <Link href="/commander" className="btn-primary">
            {t("checkout")}
          </Link>
        </div>
      </div>
    </div>
  );
}
