import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getStoreInfo, getWilayas } from "@/lib/api";
import type { ShippingWilaya } from "@/lib/types";
import { FREE_SHIPPING_THRESHOLD, formatPrice } from "@/lib/utils";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Delivery");
  return { title: t("title") };
}

export default async function LivraisonPage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations("Delivery");

  const [info, wilayas] = await Promise.all([
    getStoreInfo().catch(() => null),
    getWilayas().catch((): ShippingWilaya[] => []),
  ]);
  const threshold = info?.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD;

  return (
    <div className="max-w-6xl mx-auto px-4 py-14">
      <div className="eyebrow">{t("eyebrow")}</div>
      <h1 className="font-serif text-3xl sm:text-4xl text-espresso mt-2">{t("title")}</h1>
      <p className="text-espresso/70 mt-3 max-w-2xl">{t("subtitle")}</p>

      <div className="grid lg:grid-cols-2 gap-12 mt-12">
        <section className="space-y-10">
          <div>
            <h2 className="font-serif text-xl text-espresso mb-4">{t("howTitle")}</h2>
            <ol className="space-y-3 text-espresso/80 list-decimal ps-5">
              <li>{t("how1")}</li>
              <li>{t("how2")}</li>
              <li>{t("how3")}</li>
            </ol>
          </div>

          {threshold > 0 && (
            <div>
              <h2 className="font-serif text-xl text-espresso mb-4">{t("freeTitle")}</h2>
              <p className="text-espresso/80">{t("freeText", { threshold: formatPrice(threshold) })}</p>
            </div>
          )}

          <div>
            <h2 className="font-serif text-xl text-espresso mb-4">{t("returnsTitle")}</h2>
            <p className="text-espresso/80">{t("returnsText")}</p>
            <Link href="/contact" className="btn-outline inline-block mt-5">
              {t("contactCta")}
            </Link>
          </div>
        </section>

        {wilayas.length > 0 && (
          <section>
            <h2 className="font-serif text-xl text-espresso mb-4">{t("pricesTitle")}</h2>
            <div className="bg-white border border-gold/20 rounded-xl max-h-[34rem] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white border-b border-gold/20 text-xs uppercase tracking-wide text-espresso/60">
                  <tr>
                    <th className="text-start px-4 py-3">{t("colWilaya")}</th>
                    <th className="text-end px-4 py-3">{t("colHome")}</th>
                    <th className="text-end px-4 py-3">{t("colAgency")}</th>
                  </tr>
                </thead>
                <tbody>
                  {wilayas.map((w) => (
                    <tr key={w._id} className="border-b border-gold/10 last:border-0">
                      <td className="px-4 py-2">
                        <span className="text-espresso/40 me-2">{String(w.numero).padStart(2, "0")}</span>
                        {w.nom}
                      </td>
                      <td className="px-4 py-2 text-end whitespace-nowrap">{formatPrice(w.prixDomicile)}</td>
                      <td className="px-4 py-2 text-end whitespace-nowrap">{formatPrice(w.prixAgence)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
