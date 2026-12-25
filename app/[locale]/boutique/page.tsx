import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/routing";
import { getCategories, getProducts, type ProductSort } from "@/lib/api";
import type { Category, Pagination, Product } from "@/lib/types";
import { PageTop } from "@/components/PageTop";
import { ProductGrid } from "@/components/ProductCard";
import { categoryName } from "@/lib/honeys";
import { alternates } from "@/lib/seo";

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Boutique" });
  return { title: t("title"), description: t("description"), alternates: alternates(locale, "/boutique") };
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

  const active = categories.find((c) => c.slug === categorie);
  const pill = (on: boolean) =>
    `inline-flex min-h-[48px] shrink-0 items-center rounded-full px-5 text-base font-semibold transition-colors ${
      on ? "bg-ink text-milk" : "shadow-[inset_0_0_0_2px_#2B1505] hover:bg-ink/10"
    }`;

  return (
    <>
      <PageTop title={active ? categoryName(active, locale) : t("title")} small />

      <section className="mx-auto max-w-[1440px] px-3 pb-24 pt-4 sm:px-5 lg:px-12 lg:pb-36">
        <div className="mb-8 flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          {categories.length > 0 && (
            <nav aria-label={t("categories")} className="no-bar -mx-3 flex gap-2.5 overflow-x-auto px-3 py-1 sm:-mx-5 sm:px-5 lg:mx-0 lg:flex-wrap lg:px-0">
              <Link href={shopHref(current, { categorie: "", page: "1" })} aria-current={!categorie ? "true" : undefined} className={pill(!categorie)}>
                {t("allCategories")}
              </Link>
              {categories.map((c) => (
                <Link
                  key={c._id}
                  href={shopHref(current, { categorie: c.slug, page: "1" })}
                  aria-current={categorie === c.slug ? "true" : undefined}
                  className={pill(categorie === c.slug)}
                >
                  {categoryName(c, locale)}
                </Link>
              ))}
            </nav>
          )}
          <form method="get" className="flex items-center gap-2.5">
            {categorie && <input type="hidden" name="categorie" value={categorie} />}
            <input type="search" name="q" defaultValue={q} placeholder={t("searchExample")} aria-label={t("searchPlaceholder")} className="field !mt-0 min-w-0 flex-1 lg:max-w-56" />
            <select name="sort" defaultValue={sort} aria-label={t("sortBy")} className="field !mt-0 min-w-0 flex-1 lg:max-w-56">
              <option value="newest">{t("sortNewest")}</option>
              <option value="price_asc">{t("sortPriceAsc")}</option>
              <option value="price_desc">{t("sortPriceDesc")}</option>
            </select>
            <button type="submit" className="btn-ink !px-5">
              {t("apply")}
            </button>
          </form>
        </div>

        {error && <p className="px-2 py-16 text-lg">{error}</p>}

        {!error && products.length === 0 && (
          <div className="px-2 py-16">
            <p className="text-2xl font-semibold">{q ? t("noResult", { q }) : t("noProducts")}</p>
            {(q || categorie) && (
              <Link href="/boutique" className="btn-ink mt-6">
                {t("showAll")}
              </Link>
            )}
          </div>
        )}

        {!error && products.length > 0 && <ProductGrid products={products} eager={3} />}

        {pagination && pagination.totalPages > 1 && (
          <nav className="mt-12 flex flex-wrap items-center justify-center gap-2.5" aria-label={t("pages")}>
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={shopHref(current, { page: String(p) })}
                aria-current={p === pagination!.currentPage ? "page" : undefined}
                className={`grid h-12 w-12 place-items-center rounded-full text-lg font-semibold ${
                  p === pagination!.currentPage ? "bg-ink text-milk" : "shadow-[inset_0_0_0_2px_#2B1505] hover:bg-ink/10"
                }`}
              >
                {p}
              </Link>
            ))}
          </nav>
        )}
      </section>
    </>
  );
}
