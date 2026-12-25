"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Price } from "./Price";

export interface WilayaPrice {
  n: number;
  name: string;
  home: number;
  office: number;
}

/** Pick a wilaya, read the two delivery prices (they come from the shop settings). */
export function DeliveryPrice({ wilayas }: { wilayas: WilayaPrice[] }) {
  const t = useTranslations("DeliveryPrice");
  const [n, setN] = useState(wilayas.find((w) => w.n === 16)?.n ?? wilayas[0]?.n);
  const w = wilayas.find((x) => x.n === n);
  if (!w) return null;

  return (
    <div>
      <label className="block text-lg font-semibold" htmlFor="wilaya-price">
        {t("label")}
      </label>
      <select id="wilaya-price" value={n} onChange={(e) => setN(Number(e.target.value))} className="field max-w-md !min-h-[60px] text-lg">
        {wilayas.map((x) => (
          <option key={x.n} value={x.n}>
            {String(x.n).padStart(2, "0")} {x.name}
          </option>
        ))}
      </select>
      <dl className="mt-8 flex flex-wrap gap-x-14 gap-y-6" aria-live="polite">
        <div>
          <dt className="text-lg">{t("home")}</dt>
          <dd className="display mt-1 text-5xl lg:text-7xl"><Price value={w.home} /></dd>
        </div>
        <div>
          <dt className="text-lg">{t("office")}</dt>
          <dd className="display mt-1 text-5xl lg:text-7xl"><Price value={w.office} /></dd>
        </div>
      </dl>
    </div>
  );
}
