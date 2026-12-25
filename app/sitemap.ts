import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/api";
import { blogPosts } from "@/lib/blog-data";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getProducts({ limit: 100 });
  const paths = [
    "", "/boutique", "/livraison", "/blog", "/a-propos", "/contact",
    ...products.map((p) => `/produit/${encodeURIComponent(p.slug)}`),
    ...blogPosts.map((p) => `/blog/${p.slug}`),
  ];
  return paths.flatMap((path) =>
    ["fr", "ar"].map((l) => ({
      url: `${SITE_URL}/${l}${path}`,
      alternates: { languages: { fr: `${SITE_URL}/fr${path}`, ar: `${SITE_URL}/ar${path}` } },
    }))
  );
}
