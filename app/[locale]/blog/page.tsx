import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/routing";
import { PageTop } from "@/components/PageTop";
import { blogPosts } from "@/lib/blog-data";
import { alternates } from "@/lib/seo";

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Blog" });
  return { title: t("title"), description: t("subtitle"), alternates: alternates(locale, "/blog") };
}

export default async function BlogPage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations("Blog");
  const l = locale === "ar" ? "ar" : "fr";

  return (
    <>
      <PageTop title={t("title")}>{t("subtitle")}</PageTop>
      <div className="mx-auto grid max-w-[1440px] gap-3 px-3 pb-24 pt-4 sm:gap-5 sm:px-5 lg:grid-cols-2 lg:px-12 lg:pb-36">
        {blogPosts.map((post, i) => (
          <article key={post.slug} className={`tile grid min-h-[20rem] grid-cols-[1.5fr_1fr] gap-4 p-6 sm:p-9 ${i === 0 ? "lg:col-span-2 lg:min-h-[26rem]" : ""}`} style={{ background: post.colour }}>
            <div className="flex flex-col">
              <h2 className={`display text-4xl sm:text-5xl ${i === 0 ? "lg:text-7xl" : ""}`}>
                <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">
                  {post.title[l]}
                </Link>
              </h2>
              <p className="mt-4 max-w-[40ch] text-lg leading-snug">{post.excerpt[l]}</p>
            </div>
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.image.src} alt="" width={post.image.w} height={post.image.h} loading={i === 0 ? "eager" : "lazy"} className="pot absolute inset-0 m-auto h-auto max-h-full w-auto max-w-full scale-110 object-contain" />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
