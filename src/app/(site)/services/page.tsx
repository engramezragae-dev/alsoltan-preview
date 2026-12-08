import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import ContactActions from "@/components/ContactActions";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: t(locale, "services.title"), description: t(locale, "services.intro") };
}

export default async function ServicesPage() {
  const locale = await getLocale();
  const settings = await getSettings();
  const services = [
    { title: t(locale, "services.buy.title"), text: t(locale, "services.buy.text") },
    { title: t(locale, "services.rent.title"), text: t(locale, "services.rent.text") },
    { title: t(locale, "services.manage.title"), text: t(locale, "services.manage.text") },
    { title: t(locale, "services.marketing.title"), text: t(locale, "services.marketing.text") },
    { title: t(locale, "services.consult.title"), text: t(locale, "services.consult.text") },
    { title: t(locale, "services.invest.title"), text: t(locale, "services.invest.text") },
  ];

  return (
    <div className="container" style={{ paddingBlock: "clamp(28px,5vw,64px)" }}>
      <span className="eyebrow">{t(locale, "nav.services")}</span>
      <h1 className="display" style={{ marginBlock: "12px 16px", fontSize: "clamp(1.9rem,3.6vw,3rem)" }}>
        {t(locale, "services.title")}
      </h1>
      <p className="lede">{t(locale, "services.intro")}</p>

      <div className="grid grid-3" style={{ marginBlockStart: "clamp(24px,4vw,48px)" }}>
        {services.map((service, index) => (
          <div className="service" key={service.title}>
            <span className="tiny num muted">{String(index + 1).padStart(2, "0")}</span>
            <h2 className="h3" style={{ marginBlock: "6px 8px" }}>
              {service.title}
            </h2>
            <p>{service.text}</p>
          </div>
        ))}
      </div>

      <div className="form-card" style={{ marginBlockStart: "clamp(28px,4vw,48px)" }}>
        <h2 className="h3" style={{ marginBlockEnd: 10 }}>
          {t(locale, "contact.title")}
        </h2>
        <p className="small muted">{t(locale, "form.leadIntro")}</p>
        <div className="row">
          <Link href="/contact" className="btn btn-gold btn-sm">
            {t(locale, "contact.formTitle")}
          </Link>
          <ContactActions locale={locale} settings={settings} compact />
        </div>
      </div>
    </div>
  );
}
