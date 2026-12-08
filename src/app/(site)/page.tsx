import Link from "next/link";
import { all } from "@/lib/db";
import { getLocale, getVisitorId } from "@/lib/locale";
import { pick, t, translator, dictSubset } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { getSettings, settingValue, facebookUrl, isConfirmed, publicContacts, demoModeOn } from "@/lib/settings";
import { featuredProperties, latestProperties, statusCounts, favoriteIds } from "@/lib/properties";
import { toggleFavoriteAction, submitLeadAction } from "@/app/actions";
import PropertyCard from "@/components/PropertyCard";
import SearchBar from "@/components/SearchBar";
import Reveal from "@/components/Reveal";
import Icon from "@/components/Icon";
import ContactActions from "@/components/ContactActions";
import LeadForm from "@/components/LeadForm";
import { DemoBadge } from "@/components/Badges";

export const dynamic = "force-dynamic";

type SectionRow = {
  key: string;
  visible: number;
  sort_order: number;
  title_ar: string;
  title_en: string;
  subtitle_ar: string;
  subtitle_en: string;
  body_ar: string;
  body_en: string;
  image_url: string;
};

export default async function HomePage() {
  const locale = await getLocale();
  const tr = translator(locale);
  const settings = await getSettings();

  const [sections, categories, areas, featured, latest, counts] = await Promise.all([
    all<SectionRow>("SELECT * FROM homepage_sections ORDER BY sort_order ASC"),
    all<{ slug: string; name_ar: string; name_en: string }>("SELECT slug, name_ar, name_en FROM categories ORDER BY sort_order"),
    all<{ slug: string; name_ar: string; name_en: string; is_covered: number }>("SELECT slug, name_ar, name_en, is_covered FROM areas ORDER BY sort_order"),
    featuredProperties(6),
    latestProperties(6),
    statusCounts(),
  ]);

  const saved = await favoriteIds(await getVisitorId());
  const hero = sections.find((s) => s.key === "hero");
  const demoOn = demoModeOn(settings);
  const formDict = dictSubset(locale, ["form.", "common."]);
  const fb = facebookUrl(settings);
  const followers = isConfirmed(settings, "facebook_followers") ? settingValue(settings, "facebook_followers") : "";
  const reactions = isConfirmed(settings, "facebook_reactions") ? settingValue(settings, "facebook_reactions") : "";
  const reviews = isConfirmed(settings, "facebook_reviews") ? settingValue(settings, "facebook_reviews") : "";
  const communityMembers = isConfirmed(settings, "facebook_community_members") ? settingValue(settings, "facebook_community_members") : "";
  const communityName = settingValue(settings, "facebook_community_name");
  const captured = settingValue(settings, "social_proof_captured");
  const coveredAreas = areas.filter((a) => a.is_covered);
  const contacts = publicContacts(settings);

  const sectionTitle = (key: string) => {
    const row = sections.find((s) => s.key === key);
    return row ? pick(locale, row.title_ar, row.title_en) : key;
  };
  const sectionSub = (key: string) => {
    const row = sections.find((s) => s.key === key);
    return row ? pick(locale, row.subtitle_ar, row.subtitle_en) : "";
  };
  const sectionBody = (key: string) => {
    const row = sections.find((s) => s.key === key);
    return row ? pick(locale, row.body_ar, row.body_en) : "";
  };

  const services = [
    { title: tr("services.buy.title"), text: tr("services.buy.text") },
    { title: tr("services.rent.title"), text: tr("services.rent.text") },
    { title: tr("services.manage.title"), text: tr("services.manage.text") },
    { title: tr("services.marketing.title"), text: tr("services.marketing.text") },
    { title: tr("services.consult.title"), text: tr("services.consult.text") },
    { title: tr("services.invest.title"), text: tr("services.invest.text") },
  ];

  const why = [
    { title: tr("home.why.integrated"), text: tr("home.why.integratedText") },
    { title: tr("home.why.team"), text: tr("home.why.teamText") },
    { title: tr("home.why.local"), text: tr("home.why.localText") },
    { title: tr("home.why.verified"), text: tr("home.why.verifiedText") },
  ];

  const blocks: Record<string, React.ReactNode> = {
    hero: (
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="eyebrow">{t(locale, "home.hero.eyebrow")}</span>
            <h1>{hero ? pick(locale, hero.title_ar, hero.title_en) : ""}</h1>
            <p>{hero ? pick(locale, hero.subtitle_ar, hero.subtitle_en) : ""}</p>
            <div className="hero-actions">
              <Link href="/properties" className="btn btn-gold">
                {t(locale, "home.hero.cta")}
                <Icon name="arrow-end" size={16} />
              </Link>
              {contacts.length ? (
                <Link
                  href="/contact"
                  className="btn btn-outline"
                  style={{ color: "var(--ivory)", borderColor: "rgba(247,243,234,.4)" }}
                >
                  {t(locale, "home.hero.secondary")}
                </Link>
              ) : null}
            </div>
            <div className="hero-stats">
              {counts.availableReal > 0 ? (
                <div className="hero-stat">
                  <b className="num">{formatNumber(counts.availableReal, locale)}</b>
                  <span>{t(locale, "status.available")}</span>
                </div>
              ) : null}
              {coveredAreas.length > 0 ? (
                <div className="hero-stat">
                  <b className="num">{formatNumber(coveredAreas.length, locale)}</b>
                  <span>{t(locale, "home.areas.covered")}</span>
                </div>
              ) : null}
              {followers ? (
                <div className="hero-stat">
                  <b className="num">{followers}</b>
                  <span>{t(locale, "home.social.followers")}</span>
                </div>
              ) : null}
            </div>
          </div>
          <div className="hero-plate">
            <img
              src={settingValue(settings, "logo_url", "/brand/logo-full.jpg")}
              alt={settingValue(settings, "company_name_ar")}
              width={574}
              height={330}
            />
          </div>
        </div>
      </section>
    ),
    search: (
      <div className="container searchbar-float">
        <SearchBar locale={locale} categories={categories} areas={areas} />
      </div>
    ),
    featured:
      featured.length > 0 ? (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">{sectionTitle("featured")}</span>
                <h2 className="h2" style={{ marginBlockStart: 8 }}>
                  {sectionSub("featured")}
                </h2>
              </div>
              <Link href="/properties" className="btn btn-outline btn-sm">
                {t(locale, "props.title")} <Icon name="arrow-end" size={15} />
              </Link>
            </div>
            <div className="grid grid-3">
              {featured.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  locale={locale}
                  saved={saved.has(property.id)}
                  toggleFavorite={toggleFavoriteAction}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null,
    latest: (
      <section className="section section-2">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">{sectionTitle("latest")}</span>
              <h2 className="h2" style={{ marginBlockStart: 8 }}>
                {sectionSub("latest")}
              </h2>
            </div>
          </div>
          {latest.length ? (
            <div className="grid grid-3">
              {latest.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  locale={locale}
                  saved={saved.has(property.id)}
                  toggleFavorite={toggleFavoriteAction}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">{t(locale, "home.latest.empty")}</div>
          )}
        </div>
      </section>
    ),
    areas: (
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">{sectionTitle("areas")}</span>
              <h2 className="h2" style={{ marginBlockStart: 8 }}>
                {sectionSub("areas")}
              </h2>
            </div>
          </div>
          <div className="grid grid-4">
            {coveredAreas.map((area) => (
              <Link key={area.slug} href={`/properties?area=${area.slug}`} className="area-card">
                <Icon name="pin" size={18} />
                <b>{pick(locale, area.name_ar, area.name_en)}</b>
                <span className="tiny muted">{t(locale, "nav.properties")}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    ),
    about: (
      <section className="section section-dark">
        <div className="container">
          <div className="grid grid-2" style={{ alignItems: "center" }}>
            <div>
              <span className="eyebrow" style={{ color: "var(--gold-2)" }}>
                {sectionTitle("about")}
              </span>
              <h2 className="h2" style={{ marginBlock: "10px 18px" }}>
                {sectionSub("about")}
              </h2>
              <p className="quote-block" style={{ color: "rgba(247,243,234,.9)" }}>
                {sectionBody("about")}
              </p>
              <div className="row" style={{ marginBlockStart: 24 }}>
                <Link href="/about" className="btn btn-gold btn-sm">
                  {t(locale, "home.about.more")}
                </Link>
              </div>
            </div>
            <div className="grid grid-2" style={{ gap: 18 }}>
              {why.map((item) => (
                <div key={item.title} style={{ borderTop: "1px solid rgba(247,243,234,.16)", paddingBlockStart: 12 }}>
                  <h3 style={{ fontSize: "1rem", color: "var(--ivory)", marginBlockEnd: 4 }}>{item.title}</h3>
                  <p style={{ color: "rgba(247,243,234,.66)", fontSize: ".88rem", margin: 0 }}>{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    ),
    services: (
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">{sectionTitle("services")}</span>
              <h2 className="h2" style={{ marginBlockStart: 8 }}>
                {t(locale, "services.intro")}
              </h2>
            </div>
            <Link href="/services" className="btn btn-outline btn-sm">
              {t(locale, "nav.services")} <Icon name="arrow-end" size={15} />
            </Link>
          </div>
          <div className="grid grid-3">
            {services.map((service) => (
              <div className="service" key={service.title}>
                <h3>{service.title}</h3>
                <p>{service.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    ),
    social_proof:
      followers || reactions || reviews || communityMembers ? (
        <section className="section-tight">
          <div className="container">
            <div className="stats-strip">
              {followers ? (
                <div className="stat">
                  <b className="num">{followers}</b>
                  <span>{t(locale, "home.social.followers")}</span>
                </div>
              ) : null}
              {reactions ? (
                <div className="stat">
                  <b className="num">{reactions}</b>
                  <span>{t(locale, "home.social.reactions")}</span>
                </div>
              ) : null}
              {reviews ? (
                <div className="stat">
                  <b className="num">{reviews}</b>
                  <span>{t(locale, "home.social.reviews")}</span>
                </div>
              ) : null}
              {communityMembers ? (
                <div className="stat">
                  <b className="num">{communityMembers}</b>
                  <span>
                    {communityName ? `${communityName} · ${t(locale, "home.social.community")}` : t(locale, "home.social.community")}
                  </span>
                </div>
              ) : null}
            </div>
            <p className="tiny muted" style={{ marginBlockStart: 10 }}>
              {t(locale, "home.social.caption", { date: captured })}
              {fb ? (
                <>
                  {" · "}
                  <a href={fb} target="_blank" rel="noopener noreferrer nofollow" style={{ color: "var(--gold-3)" }}>
                    Facebook
                  </a>
                </>
              ) : null}
            </p>
          </div>
        </section>
      ) : null,
    cta: (
      <section className="section section-2">
        <div className="container">
          <div className="grid grid-2" style={{ alignItems: "start" }}>
            <div>
              <span className="eyebrow">{sectionTitle("cta")}</span>
              <h2 className="h2" style={{ marginBlock: "10px 14px" }}>
                {sectionSub("cta")}
              </h2>
              <p className="lede">{t(locale, "form.leadIntro")}</p>
              <div style={{ marginBlockStart: 20 }}>
                <ContactActions locale={locale} settings={settings} />
              </div>
              {demoOn ? (
                <div className="notice" style={{ marginBlockStart: 20 }}>
                  <div>
                    <DemoBadge locale={locale} /> <span>{t(locale, "demo.notice")}</span>
                  </div>
                </div>
              ) : null}
            </div>
            <div className="form-card">
              <h3 className="h3" style={{ marginBlockEnd: 12 }}>
                {t(locale, "form.leadTitle")}
              </h3>
              <LeadForm action={submitLeadAction} dict={formDict} />
            </div>
          </div>
        </div>
      </section>
    ),
  };

  return (
    <>
      {sections
        .filter((section) => section.visible === 1 && blocks[section.key])
        .map((section) => (
          <Reveal key={section.key}>{blocks[section.key]}</Reveal>
        ))}
    </>
  );
}
