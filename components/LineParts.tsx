"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import type { CartLine } from "@/context/CartContext";
import { sizeLabel } from "@/lib/honeys";

/** Picture of a cart line. */
export function LineImage({ line, size }: { line: CartLine; size: number }) {
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-2xl bg-honey" style={{ width: size, height: size }}>
      {line.image && <Image src={line.image} alt="" fill sizes={`${size}px`} className="object-cover" />}
    </span>
  );
}

export function useLineName() {
  const locale = useLocale();
  return {
    name: (l: CartLine) => (locale === "ar" && l.nameAr) || l.name,
    size: (l: CartLine) => (l.variantLabel ? sizeLabel(l.variantLabel, locale) : ""),
  };
}

export function Stepper({ value, max, onChange }: { value: number; max: number; onChange: (n: number) => void }) {
  const t = useTranslations("ProductPage");
  const b = "grid h-11 w-11 place-items-center rounded-full text-xl hover:bg-ink/10 disabled:opacity-35 disabled:hover:bg-transparent";
  return (
    <div className="inline-flex items-center rounded-full shadow-[inset_0_0_0_2px_#2B1505]" role="group" aria-label={t("quantity")}>
      <button type="button" className={b} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={t("less")}>−</button>
      <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className={b} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t("more")}>+</button>
    </div>
  );
}
