import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { PageTop } from "@/components/PageTop";
import { blogPosts } from "@/lib/blog-data";
import { alternates } from "@/lib/seo";

export function generateStaticParams() {
  return blogPosts.map((p) => ({ slug: p.slug }));
}

type Params = { params: { slug: string; locale: string } };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = blogPosts.find((p) => p.slug === params.slug);
  if (!post) return { title: "Miel d'Or" };
  const l = params.locale === "ar" ? "ar" : "fr";
  return { title: post.title[l], description: post.excerpt[l], alternates: alternates(params.locale, `/blog/${post.slug}`) };
}

export default async function BlogPostPage({ params }: Params) {
  setRequestLocale(params.locale);
  const post = blogPosts.find((p) => p.slug === params.slug);
  if (!post) notFound();
  const t = await getTranslations("Blog");
  const l = params.locale === "ar" ? "ar" : "fr";

  return (
    <article>
      <PageTop title={post.title[l]} colour={post.colour}>{post.excerpt[l]}</PageTop>
      <div className="mx-auto grid max-w-[1440px] items-start gap-14 px-5 pb-24 pt-4 lg:grid-cols-[1.6fr_1fr] lg:px-12 lg:pb-36">
        <div className="grid max-w-[62ch] gap-12">
          {post.sections.map((s) => (
            <section key={s.title.fr}>
              <h2 className="display text-4xl lg:text-5xl">{s.title[l]}</h2>
              <p className="mt-4 text-xl leading-relaxed">{s.text[l]}</p>
            </section>
          ))}
          <p>
            <Link href="/boutique" className="btn-ink">{t("cta")}</Link>
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={post.image.src} alt="" width={post.image.w} height={post.image.h} className="mx-auto h-auto w-3/4 max-w-[420px] lg:sticky lg:top-28 lg:w-full" />
      </div>
    </article>
  );
}
