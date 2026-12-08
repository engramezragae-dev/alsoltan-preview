import type { Metadata } from "next";
import { all } from "@/lib/db";
import { getLocale } from "@/lib/locale";
import { pick, t } from "@/lib/i18n";
import { getSettings, settingValue, isConfirmed, facebookUrl, companyName } from "@/lib/settings";
import Link from "next/link";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: t(locale, "about.title"), description: t(locale, "about.lead") };
}

export default async function AboutPage() {
  const locale = await getLocale();
  const settings = await getSettings();
  const section = await all<{ body_ar: string; body_en: string; title_ar: string; title_en: string; subtitle_ar: string; subtitle_en: string }>(
    "SELECT body_ar, body_en, title_ar, title_en, subtitle_ar, subtitle_en FROM homepage_sections WHERE key = 'about'"
  ).then((rows) => rows[0]);
  const body = section ? pick(locale, section.body_ar, section.body_en) : "";
  const fb = facebookUrl(settings);
  const category = settingValue(settings, "facebook_category");
  const location = pick(locale, settingValue(settings, "facebook_location_ar"), settingValue(settings, "facebook_location_en"));
  const channel = settingValue(settings, "facebook_community_name");
  const channelMembers = settingValue(settings, "facebook_community_members");
  const followers = settingValue(settings, "facebook_followers");
  const reviews = settingValue(settings, "facebook_reviews");
  const captured = settingValue(settings, "social_proof_captured");

  const facts = [
    { label: t(locale, "about.category"), value: category },
    { label: t(locale, "about.location"), value: location },
    { label: t(locale, "home.social.followers"), value: followers },
    { label: t(locale, "home.social.reviews"), value: reviews },
    { label: t(locale, "about.channel"), value: channel ? `${channel}${channelMembers ? ` · ${channelMembers}` : ""}` : "" },
  ].filter((f) => f.value);

  return (
    <div className="container" style={{ paddingBlock: "clamp(28px,5vw,64px)" }}>
      <div className="grid grid-2" style={{ alignItems: "start", gap: "clamp(24px,4vw,56px)" }}>
        <div>
          <span className="eyebrow">{companyName(settings, locale)}</span>
          <h1 className="display" style={{ marginBlock: "12px 18px", fontSize: "clamp(1.9rem,3.6vw,3rem)" }}>
            {t(locale, "about.title")}
          </h1>
          <p className="lede">{t(locale, "about.lead")}</p>
          <div className="prose">
            <p>{body}</p>
          </div>
          <p className="tiny muted">{t(locale, "about.sourceNote")}</p>
          {fb ? (
            <a href={fb} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-outline btn-sm" style={{ marginBlockStart: 8 }}>
              <Icon name="facebook" size={15} /> Facebook
            </a>
          ) : null}
        </div>

        <div className="stack" style={{ gap: 20 }}>
          <div className="panel" style={{ margin: 0 }}>
            <h2>{t(locale, "about.facts")}</h2>
            <dl className="stack" style={{ gap: 12 }}>
              {facts.map((fact) => (
                <div key={fact.label} className="row-between" style={{ gap: 12 }}>
                  <dt className="small muted">{fact.label}</dt>
                  <dd className="num" style={{ margin: 0, fontWeight: 500 }}>
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="tiny muted" style={{ marginBlock: "12px 0" }}>
              {t(locale, "home.social.caption", { date: captured })}
            </p>
          </div>
          <div className="form-card">
            <h2 className="h3" style={{ marginBlockEnd: 8 }}>
              {t(locale, "contact.title")}
            </h2>
            <p className="small muted">{t(locale, "contact.intro")}</p>
            <Link href="/contact" className="btn btn-gold btn-sm">
              {t(locale, "contact.formTitle")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
