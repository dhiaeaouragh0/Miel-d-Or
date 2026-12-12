import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/routing";
import { getCategories, getProducts, type ProductSort } from "@/lib/api";
import type { Category, Pagination, Product } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { BeeIcon } from "@/components/Hex";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Boutique");
  return { title: t("title") };
}

const LIMIT = 12;
const SORTS: ProductSort[] = ["newest", "price_asc", "price_desc"];

type Search = { page?: string; sort?: string; categorie?: string; q?: string };

function shopHref(current: Search, change: Partial<Search>) {
  const next = { ...current, ...change };
  const qs = new URLSearchParams();
  if (next.categorie) qs.set("categorie", next.categorie);
  if (next.q) qs.set("q", next.q);
  if (next.sort && next.sort !== "newest") qs.set("sort", next.sort);
  if (next.page && next.page !== "1") qs.set("page", next.page);
  const s = qs.toString();
  return s ? `/boutique?${s}` : "/boutique";
}

export default async function BoutiquePage({
  params: { locale },
  searchParams,
}: {
  params: { locale: string };
  searchParams: Search;
}) {
  setRequestLocale(locale);
  const t = await getTranslations("Boutique");
  const page = Math.max(1, Number(searchParams.page) || 1);
  const sort = SORTS.includes(searchParams.sort as ProductSort) ? (searchParams.sort as ProductSort) : "newest";
  const categorie = searchParams.categorie?.slice(0, 100) || "";
  const q = searchParams.q?.trim().slice(0, 100) || "";
  const current: Search = { sort, categorie, q };

  let products: Product[] = [];
  let pagination: Pagination | null = null;
  let categories: Category[] = [];
  let error: string | null = null;

  try {
    const [res, cats] = await Promise.all([
      getProducts({ page, limit: LIMIT, sort, category: categorie || undefined, search: q || undefined }),
      getCategories().catch(() => []),
    ]);
    products = res.products;
    pagination = res.pagination;
    categories = cats;
  } catch {
    error = t("loadError");
  }

  const activeCategory = categories.find((c) => c.slug === categorie);

  return (
    <section className="max-w-7xl mx-auto px-4 py-14">
      <div className="text-center mb-10">
        <div className="eyebrow">{t("eyebrow")}</div>
        <h1 className="font-serif text-3xl sm:text-4xl text-espresso mt-2">{activeCategory?.name ?? t("title")}</h1>
      </div>

      {categories.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          <Link
            href={shopHref(current, { categorie: "", page: "1" })}
            className={`px-4 py-1.5 rounded-full text-sm border ${
              !categorie ? "bg-gold text-white border-gold" : "border-gold/30 text-espresso hover:border-gold"
            }`}
          >
            {t("allCategories")}
          </Link>
          {categories.map((c) => (
            <Link
              key={c._id}
              href={shopHref(current, { categorie: c.slug, page: "1" })}
              className={`px-4 py-1.5 rounded-full text-sm border ${
                categorie === c.slug ? "bg-gold text-white border-gold" : "border-gold/30 text-espresso hover:border-gold"
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
        <p className="text-sm text-espresso/60">
          {pagination ? `${pagination.totalProducts} ${t("productCount")}` : ""}
        </p>
        <form method="get" className="flex items-center gap-2 flex-wrap">
          {categorie && <input type="hidden" name="categorie" value={categorie} />}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="rounded-md border border-gold/30 bg-white text-sm px-3 py-2 focus-ring w-44"
          />
          <select
            id="sort"
            name="sort"
            defaultValue={sort}
            aria-label={t("sortBy")}
            className="rounded-md border border-gold/30 bg-white text-sm px-3 py-2 focus-ring"
          >
            <option value="newest">{t("sortNewest")}</option>
            <option value="price_asc">{t("sortPriceAsc")}</option>
            <option value="price_desc">{t("sortPriceDesc")}</option>
          </select>
          <button type="submit" className="btn-outline text-sm py-2 px-3">
            {t("apply")}
          </button>
        </form>
      </div>

      {error && <p className="text-center text-espresso/60 py-12">{error}</p>}

      {!error && products.length === 0 && (
        <div className="text-center py-20">
          <BeeIcon className="w-10 h-10 text-gold/40 mx-auto mb-4" />
          <p className="text-espresso/60">{t("noProducts")}</p>
        </div>
      )}

      {!error && products.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <nav className="flex items-center justify-center flex-wrap gap-2 mt-12" aria-label="Pagination">
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={shopHref(current, { page: String(p) })}
              aria-current={p === pagination!.currentPage ? "page" : undefined}
              className={`w-9 h-9 rounded-full flex items-center justify-center text-sm border ${
                p === pagination!.currentPage
                  ? "bg-gold text-white border-gold"
                  : "border-gold/30 text-espresso hover:bg-gold/10"
              }`}
            >
              {p}
            </Link>
          ))}
        </nav>
      )}
    </section>
  );
}
