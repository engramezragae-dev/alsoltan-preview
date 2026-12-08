import type { Metadata } from "next";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: t(locale, "privacy.title") };
}

export default async function PrivacyPage() {
  const locale = await getLocale();
  const sections = [1, 2, 3, 4, 5, 6].map((n) => ({
    title: t(locale, `privacy.s${n}.title`),
    text: t(locale, `privacy.s${n}.text`),
  }));

  return (
    <div className="container container-narrow" style={{ paddingBlock: "clamp(28px,5vw,64px)" }}>
      <span className="eyebrow">{t(locale, "footer.legal")}</span>
      <h1 className="display" style={{ marginBlock: "12px 10px", fontSize: "clamp(1.8rem,3.2vw,2.6rem)" }}>
        {t(locale, "privacy.title")}
      </h1>
      <p className="tiny muted">{t(locale, "privacy.updated", { date: formatDate(new Date().toISOString(), locale) })}</p>

      <div className="notice" style={{ marginBlock: "20px" }}>
        {t(locale, "privacy.draftNotice")}
      </div>

      <div className="prose">
        {sections.map((section) => (
          <div key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
