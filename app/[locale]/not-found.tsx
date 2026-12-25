import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { PageTop } from "@/components/PageTop";

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <PageTop title={t("title")} fill>
      <p>{t("desc")}</p>
      <Link href="/boutique" className="btn-ink mt-7">
        {t("cta")}
      </Link>
    </PageTop>
  );
}
