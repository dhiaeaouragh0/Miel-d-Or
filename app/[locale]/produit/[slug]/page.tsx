import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductBySlug, getProducts, getReviews } from "@/lib/api";
import type { Product } from "@/lib/types";
import { PageTop } from "@/components/PageTop";
import { ProductGrid } from "@/components/ProductCard";
import { ProductOptions } from "@/components/ProductOptions";
import { Reviews } from "@/components/Reviews";
import { honeyOf, localText, productName } from "@/lib/honeys";
import { SITE_URL, alternates } from "@/lib/seo";
import { priceToday } from "@/lib/pricing";
import { isInStock, productImage } from "@/lib/utils";

// Rendered on the first visit, then served from cache and refreshed in the
// background at most once a minute (ISR). Stock is checked again by the
// backend when the order is placed.
export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Params = { params: { slug: string; locale: string } };

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: "ProductPage" });
  try {
    const product = await getProductBySlug(decodeURIComponent(params.slug));
    if (!product) return { title: t("notFound") };
    const name = productName(product, params.locale);
    const description = oneLine(localText(product.description, params.locale)).slice(0, 160) || name;
    const image = productImage(product);
    return {
      title: name,
      description,
      alternates: alternates(params.locale, `/produit/${product.slug}`),
      openGraph: { title: name, description, images: image ? [image] : undefined },
    };
  } catch {
    return { title: "Miel d'Or" };
  }
}

export default async function ProductPage({ params }: Params) {
  setRequestLocale(params.locale);
  const t = await getTranslations("ProductPage");

  let product: Product | null;
  try {
    product = await getProductBySlug(decodeURIComponent(params.slug));
  } catch {
    return <PageTop title={t("errorTitle")}>{t("loadError")}</PageTop>;
  }
  if (!product) notFound();

  const reviews = product.rating ? await getReviews(product._id).catch(() => null) : null;
  let related: Product[] = [];
  try {
    const { products } = await getProducts({ limit: 12 });
    related = products.filter((p) => p._id !== product!._id && isInStock(p) && !["coffret", "rayon"].includes(honeyOf(p)?.key ?? "")).slice(0, 4);
  } catch {
    related = [];
  }

  // Read by search engines. Only facts of the shop: the note comes from customers whose order was delivered.
  const prices = product.variants.map((v) => priceToday(v).unitPrice);
  const image = productImage(product);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: productName(product, params.locale),
    description: oneLine(localText(product.description, params.locale)),
    image: image ? new URL(image, SITE_URL).href : undefined,
    brand: { "@type": "Brand", name: "Miel d'Or" },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "DZD",
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: prices.length,
      availability: `https://schema.org/${isInStock(product) ? "InStock" : "OutOfStock"}`,
    },
    ...(product.rating && { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating.average, reviewCount: product.rating.count } }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductOptions product={product} />
      {product.rating && <Reviews productId={product._id} rating={product.rating} first={reviews} />}

      {related.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-3 pb-24 pt-20 sm:px-5 lg:px-12 lg:pb-36 lg:pt-28">
          <h2 className="display mb-8 px-2 text-[2.9rem] sm:text-6xl lg:px-0">{t("relatedTitle")}</h2>
          {/* four on phones (two rows of two), three on a computer */}
          <ProductGrid products={related} className="lg:[&>:nth-child(4)]:hidden" />
        </section>
      )}
    </>
  );
}
