import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { DeliveryPrice } from "@/components/DeliveryPrice";
import { Drip } from "@/components/Drip";
import { Hero, type HeroSlide } from "@/components/Hero";
import { HoneyScale } from "@/components/HoneyScale";
import { Price } from "@/components/Price";
import { ProductGrid } from "@/components/ProductCard";
import { Questions } from "@/components/Questions";
import { getProducts, getStoreInfo, getWilayas } from "@/lib/api";
import { SCALE, honeyOf, productName } from "@/lib/honeys";
import { FREE_SHIPPING_THRESHOLD, cheapest, isInStock } from "@/lib/utils";
import { alternates } from "@/lib/seo";

// Served from cache; new products and prices show up within a minute.
export const revalidate = 60;

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Meta" });
  return { title: { absolute: t("homeTitle") }, description: t("homeDescription"), alternates: alternates(locale, "") };
}

export default async function HomePage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations("Home");
  // No catch: when a read fails, Next.js keeps showing the last good page.
  const [{ products }, wilayas, info] = await Promise.all([getProducts({ limit: 24 }), getWilayas(), getStoreInfo()]);
  const threshold = info.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD;

  // One slide per honey of the scale that is really in the shop.
  const slides: HeroSlide[] = SCALE.flatMap((key) => {
    const p = products.find((x) => honeyOf(x)?.key === key && isInStock(x));
    return p ? [{ key, slug: p.slug, name: productName(p, locale), price: cheapest(p).unitPrice }] : [];
  });
  // The hero opens on the jujube honey, the best known one, then goes on from there.
  const first = slides.findIndex((s) => s.key === "jujubier");
  const hero = first > 0 ? [...slides.slice(first), ...slides.slice(0, first)] : slides;

  return (
    <>
      {hero.length > 0 ? (
        <Hero slides={hero} />
      ) : (
        <div className="bg-honey px-5 pb-16 pt-[140px] lg:px-12">
          <h1 className="display mx-auto max-w-[1344px] text-6xl lg:text-8xl">{t("title")}</h1>
        </div>
      )}

      <section id="miels" className="mx-auto max-w-[1440px] px-3 pb-20 pt-32 sm:px-5 lg:px-12 lg:pb-32 lg:pt-48">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-2 lg:mb-12 lg:px-0" data-bee="-0.1">
          <h2 className="display text-[2.9rem] sm:text-7xl lg:text-8xl">{t("title")}</h2>
          <Link href="/boutique" className="link text-lg">{t("viewAll")}</Link>
        </div>
        {products.length === 0 ? (
          <p className="px-2 py-10 text-lg">{t("noProducts")}</p>
        ) : (
          <ProductGrid products={products.slice(0, 9)} />
        )}
      </section>

      {slides.length > 1 && <HoneyScale items={slides} />}

      {wilayas.length > 0 && (
        <section>
          <div className="overflow-hidden bg-honey">
            <div className="mx-auto grid max-w-[1440px] items-center gap-x-12 px-5 pt-20 lg:grid-cols-[1.35fr_1fr] lg:px-12 lg:pt-28">
              <div className="pb-10 lg:pb-20">
                <h2 className="display text-[2.9rem] sm:text-7xl lg:max-w-[13ch] lg:text-8xl" data-bee="-0.1">{t("deliveryTitle")}</h2>
                <div className="mt-10">
                  <DeliveryPrice wilayas={wilayas.map((w) => ({ n: w.numero, name: w.nom, home: w.prixDomicile, office: w.prixAgence }))} />
                </div>
                <p className="mt-10 max-w-[48ch] text-lg leading-relaxed">
                  {t("deliveryText", { count: wilayas.length })}{" "}
                  {threshold > 0 && t.rich("deliveryFree", { price: () => <Price value={threshold} className="font-semibold" /> })}
                </p>
                <Link href="/livraison" className="link mt-5 inline-block text-lg">{t("deliveryLink")}</Link>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/miels/v1/cuillere.webp" alt="" width={700} height={1253} loading="lazy" className="mx-auto h-[340px] w-auto self-end rtl:-scale-x-100 lg:h-[640px]" />
            </div>
          </div>
          <Drip colour="#F9BE3B" />
        </section>
      )}

      <Questions />
    </>
  );
}
