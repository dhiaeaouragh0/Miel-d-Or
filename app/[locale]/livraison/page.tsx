import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { DeliveryPrice } from "@/components/DeliveryPrice";
import { PageTop } from "@/components/PageTop";
import { Price } from "@/components/Price";
import { getStoreInfo, getWilayas } from "@/lib/api";
import { alternates } from "@/lib/seo";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/utils";

export const revalidate = 300;

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Delivery" });
  return { title: t("title"), description: t("subtitle"), alternates: alternates(locale, "/livraison") };
}

export default async function LivraisonPage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations("Delivery");
  // No catch: when a read fails, Next.js keeps showing the last good page.
  const [info, wilayas] = await Promise.all([getStoreInfo(), getWilayas()]);
  const threshold = info.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD;

  return (
    <>
      <PageTop title={t("title")}>{t("subtitle")}</PageTop>
      <div className="mx-auto grid max-w-[1440px] gap-x-20 gap-y-16 px-5 pb-24 pt-4 lg:grid-cols-2 lg:px-12 lg:pb-36">
        <div className="grid content-start gap-14">
          {wilayas.length > 0 && (
            <DeliveryPrice wilayas={wilayas.map((w) => ({ n: w.numero, name: w.nom, home: w.prixDomicile, office: w.prixAgence }))} />
          )}
          <section>
            <h2 className="display text-4xl lg:text-5xl">{t("howTitle")}</h2>
            <ol className="mt-5 grid list-decimal gap-3 ps-6 text-lg leading-relaxed marker:font-semibold">
              <li>{t("how1")}</li>
              <li>{t("how2")}</li>
              <li>{t("how3")}</li>
            </ol>
          </section>
          {threshold > 0 && (
            <section>
              <h2 className="display text-4xl lg:text-5xl">{t("freeTitle")}</h2>
              <p className="mt-4 text-lg leading-relaxed">{t.rich("freeText", { price: () => <Price value={threshold} className="font-semibold" /> })}</p>
            </section>
          )}
          <section>
            <h2 className="display text-4xl lg:text-5xl">{t("returnsTitle")}</h2>
            <p className="mt-4 max-w-[50ch] text-lg leading-relaxed">{t("returnsText")}</p>
            <Link href="/contact" className="btn-ink mt-6">{t("contactCta")}</Link>
          </section>
        </div>

        {wilayas.length > 0 && (
          <section>
            <h2 className="display text-4xl lg:text-5xl">{t("pricesTitle")}</h2>
            <table className="mt-5 w-full text-lg">
              <thead>
                <tr className="border-b-2 border-ink">
                  <th scope="col" className="py-3 text-start font-semibold">{t("colWilaya")}</th>
                  <th scope="col" className="py-3 text-end font-semibold">{t("colHome")}</th>
                  <th scope="col" className="py-3 text-end font-semibold">{t("colAgency")}</th>
                </tr>
              </thead>
              <tbody>
                {wilayas.map((w) => (
                  <tr key={w._id} className="border-b border-ink/20">
                    <th scope="row" className="py-2.5 pe-2 text-start font-normal">
                      <span className="me-2 inline-block w-6 tabular-nums text-ink-soft">{String(w.numero).padStart(2, "0")}</span>
                      {w.nom}
                    </th>
                    <td className="py-2.5 text-end"><Price value={w.prixDomicile} /></td>
                    <td className="py-2.5 ps-3 text-end"><Price value={w.prixAgence} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </>
  );
}
