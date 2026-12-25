"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { HONEYS, type HoneyKey } from "@/lib/honeys";
import { Price } from "./Price";

export interface ScaleItem {
  key: HoneyKey;
  slug: string;
  name: string;
  price: number;
}

/** The six honeys side by side, palest first. Touch a colour to read its taste. */
export function HoneyScale({ items }: { items: ScaleItem[] }) {
  const t = useTranslations("Scale");
  const locale = useLocale();
  const l = locale === "ar" ? "ar" : "fr";
  const [on, setOn] = useState(Math.min(items.length - 1, 4));
  const row = useRef<HTMLDivElement>(null);
  const item = items[on];
  const notes = HONEYS[item.key].notes!;

  function keys(e: React.KeyboardEvent) {
    const back = l === "ar" ? "ArrowRight" : "ArrowLeft";
    const fwd = l === "ar" ? "ArrowLeft" : "ArrowRight";
    const to = e.key === fwd ? on + 1 : e.key === back ? on - 1 : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const i = (to + items.length) % items.length;
    setOn(i);
    row.current?.querySelectorAll<HTMLElement>("[role=tab]")[i]?.focus();
  }

  return (
    <section className="bg-ink py-20 text-milk lg:py-32">
      <div className="mx-auto max-w-[1440px] px-5 lg:px-12">
        <h2 className="display text-[2.9rem] sm:text-7xl lg:text-8xl" data-bee="0.4">{t("title")}</h2>
        <p className="mt-4 max-w-[46ch] text-lg leading-relaxed">{t("text")}</p>

        <div ref={row} role="tablist" aria-label={t("title")} onKeyDown={keys} className="mt-10 grid grid-cols-3 gap-y-6 sm:grid-cols-6 lg:mt-16">
          {items.map((it, i) => (
            <button
              key={it.key}
              id={`shade-${it.key}`}
              type="button"
              role="tab"
              aria-selected={i === on}
              aria-controls="shade-panel"
              tabIndex={i === on ? 0 : -1}
              onClick={() => setOn(i)}
              className="group flex flex-col items-center gap-3 rounded-3xl pb-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/miels/v1/teinte-${it.key}.webp`}
                alt=""
                width={300}
                height={286}
                loading="lazy"
                className={`h-auto w-[78%] transition-transform duration-300 ease-out ${i === on ? "scale-110" : "scale-[.8] group-hover:scale-90"}`}
              />
              <span className={`border-b-[3px] pb-0.5 text-base font-medium sm:text-lg ${i === on ? "border-milk" : "border-transparent"}`}>{HONEYS[it.key].word[l]}</span>
            </button>
          ))}
        </div>

        <div id="shade-panel" role="tabpanel" aria-labelledby={`shade-${item.key}`} className="mt-10 grid gap-x-10 gap-y-8 lg:mt-14 lg:grid-cols-[1.1fr_2fr]">
          <div>
            <h3 className="display text-4xl lg:text-5xl">{item.name}</h3>
            <p className="mt-2 text-lg">{t("from")} <Price value={item.price} className="font-semibold" /></p>
            <Link href={`/produit/${item.slug}`} className="btn mt-6 bg-honey text-ink hover:bg-milk">
              {t("cta")}
            </Link>
          </div>
          <dl className="grid grid-cols-1 gap-x-10 gap-y-6 text-lg sm:grid-cols-2">
            {(["colour", "taste", "texture", "pairing"] as const).map((k) => (
              <div key={k}>
                <dt className="font-semibold text-honey">{t(k)}</dt>
                <dd className="mt-1 leading-snug">{notes[k][l]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
