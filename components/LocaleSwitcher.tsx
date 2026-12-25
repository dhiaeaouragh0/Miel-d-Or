"use client";

import { useLocale } from "next-intl";
import { useParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/routing";

/** One button: it names the other language, in that language. */
export function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const next = locale === "ar" ? "fr" : "ar";

  return (
    <button
      type="button"
      lang={next}
      onClick={() =>
        router.replace(
          // @ts-expect-error -- params shape depends on the current route
          { pathname, params, query: Object.fromEntries(new URLSearchParams(window.location.search)) },
          { locale: next }
        )
      }
      className="min-h-[48px] min-w-[72px] rounded-full px-2 sm:px-3 text-center text-base font-medium hover:bg-ink/10"
      style={next === "ar" ? { fontFamily: '"Readex Bouton", system-ui, sans-serif' } : undefined}
    >
      {next === "ar" ? "العربية" : "Français"}
    </button>
  );
}
