import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { Link } from "@/i18n/routing";
import type { Product } from "@/lib/types";
import { DEFAULT_BG, honeyOf, imageSet, productName } from "@/lib/honeys";
import { cheapest, isInStock, isSiteImage, productImage } from "@/lib/utils";
import { AddButton } from "./AddButton";
import { Price } from "./Price";
import { oneDecimal } from "./Stars";

/** A tile in the colour of its honey. "wide" is used for the gift box, which takes two columns. */
export function ProductCard({ product, wide = false, priority = false }: { product: Product; wide?: boolean; priority?: boolean }) {
  const t = useTranslations("Product");
  const to = useTranslations("Offers");
  const locale = useLocale();
  const honey = honeyOf(product);
  const photo = productImage(product);
  const drawn = honey && (!photo || isSiteImage(photo)); // a real photo sent from webdz always wins
  const available = isInStock(product);
  const { unitPrice, compareAtPrice, percent, offers, several } = cheapest(product);
  const style = { "--bg": honey?.bg ?? DEFAULT_BG, "--fg": honey?.dark ? "#FFF5DF" : undefined } as CSSProperties;

  return (
    <article className={`tile flex min-h-[17.5rem] flex-col p-4 sm:min-h-[27rem] sm:p-6 ${honey?.key === "rayon" ? "col-span-2 lg:col-span-1" : wide ? "col-span-2" : ""}`} style={style}>
      <h3 className="display relative z-10 text-[1.7rem] sm:text-[2.6rem]">
        <Link href={`/produit/${product.slug}`} className="after:absolute after:inset-0 after:content-['']">
          {productName(product, locale)}
        </Link>
      </h3>
      {honey?.notes && <p className="relative z-10 mt-1 hidden max-w-[24ch] text-base leading-snug sm:block">{honey.notes.taste[locale === "ar" ? "ar" : "fr"]}</p>}
      {product.rating && (
        <p className="relative z-10 mt-1 text-sm font-semibold sm:text-base">
          <span aria-hidden="true">★</span> <bdi dir="ltr">{oneDecimal(product.rating.average)}</bdi> <span className="font-normal">({product.rating.count})</span>
        </p>
      )}

      <div className="pointer-events-none relative -z-10 my-3 flex-1">
        {drawn ? (
          <>
            {honey.plants && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/miels/v1/${honey.key}-a.webp`} alt="" width={360} height={360} loading="lazy" className="leaf leaf-1 absolute -start-[17%] bottom-[2%] w-[52%] rtl:-scale-x-100" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/miels/v1/${honey.key}-b.webp`} alt="" width={360} height={360} loading="lazy" className="leaf leaf-2 absolute -end-[9%] top-[2%] w-[34%]" />
              </>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={honey.image.src}
              srcSet={imageSet(honey)}
              sizes={wide ? "(max-width: 640px) 90vw, 50vw" : "(max-width: 640px) 34vw, 20vw"}
              width={honey.image.w}
              height={honey.image.h}
              alt=""
              loading={priority ? "eager" : "lazy"}
              className="pot absolute inset-0 m-auto h-full max-h-full w-auto max-w-full object-contain"
            />
          </>
        ) : (
          photo && <Image src={photo} alt="" fill sizes="(max-width: 640px) 50vw, 33vw" className="pot rounded-2xl object-cover" />
        )}
        {available && (percent || offers[0]) && (
          <p className={`absolute end-0 top-0 rounded-full px-3 py-1 text-sm font-semibold sm:text-base ${honey?.dark ? "bg-honey text-ink" : "bg-ink text-milk"}`}>
            {percent ? (
              <bdi dir="ltr">−{percent}&nbsp;%</bdi>
            ) : (
              to.rich("lot", { count: offers[0].quantity, price: () => <Price value={offers[0].price} /> })
            )}
          </p>
        )}
      </div>

      <div className="relative flex min-h-12 items-end justify-between gap-2">
        <p className="text-base leading-tight sm:text-lg">
          {available ? (
            <>
              {(several || compareAtPrice) && (
                <span className="block text-sm">
                  {several && t("from")} {compareAtPrice && <s><Price value={compareAtPrice} /></s>}
                </span>
              )}
              <Price value={unitPrice} className="font-semibold" />
            </>
          ) : (
            <span className="font-semibold">{t("soldOut")}</span>
          )}
        </p>
        {available && <AddButton product={product} light={honey?.dark} />}
      </div>
    </article>
  );
}

/** Tiles, three per row; the gift box takes two places. */
export function ProductGrid({ products, eager = 0, className = "" }: { products: Product[]; eager?: number; className?: string }) {
  return (
    <div className={`grid grid-flow-row-dense grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 ${className}`}>
      {products.map((p, i) => (
        <ProductCard key={p._id} product={p} wide={honeyOf(p)?.key === "coffret"} priority={i < eager} />
      ))}
    </div>
  );
}
