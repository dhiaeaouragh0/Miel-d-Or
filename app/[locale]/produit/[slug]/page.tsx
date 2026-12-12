import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductBySlug, getProducts } from "@/lib/api";
import type { Product } from "@/lib/types";
import { ProductOptions } from "@/components/ProductOptions";
import { ProductCard } from "@/components/ProductCard";
import { productImage } from "@/lib/utils";

// Rendered on the first visit, then served from cache and refreshed in the
// background at most once a minute (ISR). Stock is checked again by the
// backend when the order is placed.
export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Params = { params: { slug: string; locale: string } };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  try {
    const product = await getProductBySlug(decodeURIComponent(params.slug));
    if (!product) return { title: "Produit introuvable" };
    const description =
      product.description?.replace(/\s+/g, " ").trim().slice(0, 160) || `Découvrez ${product.name} chez Miel d'Or.`;
    const image = productImage(product);
    return {
      title: product.name,
      description,
      openGraph: { title: product.name, description, images: image ? [image] : undefined },
    };
  } catch {
    return { title: "Produit" };
  }
}

export default async function ProductPage({ params }: Params) {
  setRequestLocale(params.locale);
  const t = await getTranslations("ProductPage");

  let product: Product | null;
  try {
    product = await getProductBySlug(decodeURIComponent(params.slug));
  } catch {
    return <div className="max-w-3xl mx-auto px-4 py-24 text-center text-espresso/60">{t("loadError")}</div>;
  }
  if (!product) notFound();

  let related: Product[] = [];
  try {
    const categoryId = typeof product.category === "string" ? product.category : product.category?._id;
    const res = await getProducts({ limit: 5, category: categoryId || undefined });
    related = res.products.filter((p) => p._id !== product!._id).slice(0, 4);
  } catch {
    related = [];
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-14">
      <ProductOptions product={product} />

      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="font-serif text-2xl text-espresso mb-8">{t("relatedTitle")}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
