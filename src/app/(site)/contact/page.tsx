import type { Metadata } from "next";
import { getLocale } from "@/lib/locale";
import { t, pick, dictSubset } from "@/lib/i18n";
import { getSettings, publicContacts, facebookUrl, settingValue, isConfirmed } from "@/lib/settings";
import { submitLeadAction } from "@/app/actions";
import LeadForm from "@/components/LeadForm";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: t(locale, "contact.title"), description: t(locale, "contact.intro") };
}

const KIND_ICON = { phone: "phone", whatsapp: "whatsapp", email: "mail", facebook: "facebook", address: "pin", hours: "clock" } as const;

export default async function ContactPage() {
  const locale = await getLocale();
  const settings = await getSettings();
  const contacts = publicContacts(settings);
  const fb = facebookUrl(settings);
  const username = isConfirmed(settings, "social_facebook_username_1") ? settingValue(settings, "social_facebook_username_1") : "";
  const formDict = dictSubset(locale, ["form.", "common."]);
  const address = pick(locale, settingValue(settings, "contact_address_ar"), settingValue(settings, "contact_address_en"));
  const hours = pick(locale, settingValue(settings, "contact_hours_ar"), settingValue(settings, "contact_hours_en"));

  return (
    <div className="container" style={{ paddingBlock: "clamp(28px,5vw,64px)" }}>
      <span className="eyebrow">{t(locale, "nav.contact")}</span>
      <h1 className="display" style={{ marginBlock: "12px 16px", fontSize: "clamp(1.9rem,3.6vw,3rem)" }}>
        {t(locale, "contact.title")}
      </h1>
      <p className="lede">{t(locale, "contact.intro")}</p>

      <div className="grid grid-2" style={{ alignItems: "start", marginBlockStart: "clamp(24px,4vw,44px)" }}>
        <div className="stack" style={{ gap: 14 }}>
          {contacts.map((item) => (
            <a key={item.key} href={item.href ?? "#"} className="area-card" style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <Icon name={KIND_ICON[item.kind] ?? "phone"} size={20} />
              <span>
                <span className="tiny muted" style={{ display: "block" }}>
                  {t(locale, item.labelKey)}
                </span>
                <b className="num" dir={item.kind === "phone" || item.kind === "whatsapp" ? "ltr" : undefined}>
                  {item.value}
                </b>
              </span>
            </a>
          ))}

          {fb ? (
            <a href={fb} target="_blank" rel="noopener noreferrer nofollow" className="area-card" style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <Icon name="facebook" size={20} />
              <span>
                <span className="tiny muted" style={{ display: "block" }}>
                  {t(locale, "contact.facebook")}
                </span>
                <b>{username ? `@${username}` : "Facebook"}</b>
              </span>
            </a>
          ) : null}

          <div className="area-card" style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <Icon name="pin" size={20} />
            <span>
              <span className="tiny muted" style={{ display: "block" }}>
                {t(locale, "contact.address")}
              </span>
              <b>{address || t(locale, "contact.noAddress")}</b>
            </span>
          </div>

          {hours ? (
            <div className="area-card" style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <Icon name="clock" size={20} />
              <span>
                <span className="tiny muted" style={{ display: "block" }}>
                  {t(locale, "contact.hours")}
                </span>
                <b>{hours}</b>
              </span>
            </div>
          ) : null}
        </div>

        <div className="form-card">
          <h2 className="h3" style={{ marginBlockEnd: 6 }}>
            {t(locale, "contact.formTitle")}
          </h2>
          <p className="small muted">{t(locale, "form.leadIntro")}</p>
          <LeadForm action={submitLeadAction} dict={formDict} />
        </div>
      </div>
    </div>
  );
}
