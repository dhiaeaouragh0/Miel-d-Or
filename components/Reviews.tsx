"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getReviews } from "@/lib/api";
import { dayMonth } from "@/lib/pricing";
import type { Rating, ReviewPage } from "@/lib/types";
import { Stars, oneDecimal } from "./Stars";

const year = (date: string) => new Date(Date.parse(date) + 3_600_000).getUTCFullYear();

/** Under the name: the note, and the way to the reviews. */
export function RatingLink({ rating }: { rating?: Rating | null }) {
  const t = useTranslations("Reviews");
  if (!rating) return null;
  return (
    <a href="#avis" className="mt-3 inline-flex items-center gap-2.5 self-start text-lg font-semibold underline-offset-4 hover:underline">
      <Stars value={rating.average} size={20} />
      <span aria-hidden="true">{oneDecimal(rating.average)}</span>
      <span className="sr-only">{t("outOf", { value: oneDecimal(rating.average) })}</span>
      <span className="font-normal">{t("count", { count: rating.count })}</span>
    </a>
  );
}

/** What customers wrote after delivery. The first ones come with the page. */
export function Reviews({ productId, rating, first }: { productId: string; rating: Rating; first: ReviewPage | null }) {
  const t = useTranslations("Reviews");
  const locale = useLocale();
  const [list, setList] = useState(first?.reviews ?? []);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const more = first ? page < first.totalPages : false;

  async function loadMore() {
    setBusy(true);
    try {
      const data = await getReviews(productId, page + 1);
      setList((shown) => [...shown, ...data.reviews.filter((r) => !shown.some((s) => s._id === r._id))]);
      setPage(page + 1);
    } catch {
      // the button stays, to try again
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="avis" className="mx-auto grid max-w-[1440px] scroll-mt-20 gap-x-16 gap-y-8 px-5 pt-20 lg:grid-cols-[1fr_1.7fr] lg:px-12 lg:pt-28">
      <div>
        <h2 className="display text-[2.9rem] sm:text-6xl">{t("title")}</h2>
        <p className="mt-5 flex items-center gap-4">
          <span className="display text-6xl">{oneDecimal(rating.average)}</span>
          <span className="text-lg">
            <Stars value={rating.average} size={22} />
            <span className="block">{t("count", { count: rating.count })}</span>
          </span>
        </p>
        <p className="mt-3 max-w-[32ch] text-ink-soft">{t("real")}</p>
      </div>
      <div>
        <ul className="border-t-2 border-ink">
          {list.map((r) => (
            <li key={r._id} className="border-b-2 border-ink py-6">
              <Stars value={r.rating} size={18} />
              <span className="sr-only">{t("outOf", { value: r.rating })}</span>
              <p dir="auto" className="mt-2 max-w-[58ch] whitespace-pre-line text-start text-xl leading-relaxed [overflow-wrap:anywhere]">{r.text}</p>
              <p className="mt-2 text-ink-soft"><bdi>{r.name}</bdi>{locale === "ar" ? "، " : ", "}<bdi>{r.wilaya}</bdi> · {dayMonth(r.createdAt, locale)} {year(r.createdAt)}</p>
              {r.reply && (
                <div className="mt-4 rounded-3xl bg-milk px-5 py-4">
                  <p className="font-semibold">{t("reply")}</p>
                  <p dir="auto" className="mt-1 whitespace-pre-line text-start leading-relaxed [overflow-wrap:anywhere]">{r.reply.text}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
        {more && (
          <button type="button" onClick={loadMore} disabled={busy} className="btn-line mt-6">{t("more")}</button>
        )}
      </div>
    </section>
  );
}
