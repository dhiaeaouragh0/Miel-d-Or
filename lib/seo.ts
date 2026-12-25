export const SITE_URL = "https://miel.dhiae.space";

/** Tells search engines that a page exists in French and in Arabic. */
export function alternates(locale: string, path: string) {
  return {
    canonical: `/${locale}${path}`,
    languages: { fr: `/fr${path}`, ar: `/ar${path}`, "x-default": `/fr${path}` },
  };
}
