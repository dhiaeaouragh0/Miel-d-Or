import { useTranslations } from "next-intl";

const KEYS = ["order", "hard", "keep", "baby", "problem"] as const;

export function Questions() {
  const t = useTranslations("Questions");
  return (
    <section className="mx-auto grid max-w-[1440px] gap-x-16 gap-y-10 px-5 py-20 lg:grid-cols-[1fr_1.7fr] lg:px-12 lg:py-32">
      <h2 className="display text-[2.9rem] sm:text-7xl">{t("title")}</h2>
      <div className="border-t-2 border-ink">
        {KEYS.map((k) => (
          <details key={k} className="q border-b-2 border-ink">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-xl font-semibold leading-snug">
              {t(`${k}Q`)}
              <svg className="plus shrink-0" viewBox="0 0 24 24" width="26" height="26" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
                <path d="M12 4v16M4 12h16" />
              </svg>
            </summary>
            <p className="max-w-[58ch] pb-6 text-lg leading-relaxed text-ink-soft">{t(`${k}A`)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
