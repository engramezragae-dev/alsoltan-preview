import Link from "next/link";
import { t, pick, otherLocale, type Locale } from "@/lib/i18n";
import { companyName, primaryPhone, telHref } from "@/lib/settings";
import type { Setting } from "@/lib/settings";
import { setLanguage } from "@/app/actions";
import Icon from "./Icon";
import NavLinks from "./NavLinks";

export default function SiteHeader({
  locale,
  settings,
}: {
  locale: Locale;
  settings: Map<string, Setting>;
}) {
  const phone = primaryPhone(settings);
  const name = companyName(settings, locale);
  const mark = pick(locale, settings.get("brand_short_ar")?.value, settings.get("brand_short_en")?.value);

  const nav = [
    { href: "/", label: t(locale, "nav.home") },
    { href: "/properties", label: t(locale, "nav.properties") },
    { href: "/services", label: t(locale, "nav.services") },
    { href: "/about", label: t(locale, "nav.about") },
    { href: "/contact", label: t(locale, "nav.contact") },
  ];

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="brand" aria-label={name}>
          <span className="brand-mark">
            <img src="/brand/mark.jpg" alt="" width={46} height={46} />
          </span>
          <span className="brand-text">
            <span className="brand-name">{name}</span>
            <span className="brand-sub">{t(locale, "brand.tagline")}</span>
          </span>
        </Link>

        <NavLinks items={nav} />

        <div className="header-actions">
          {phone ? (
            <a href={telHref(phone)} className="btn btn-outline btn-sm header-cta">
              <Icon name="phone" size={15} />
              <span className="num" dir="ltr">
                {phone}
              </span>
            </a>
          ) : null}
          <form action={setLanguage} className="lang-switch">
            <input type="hidden" name="locale" value={otherLocale(locale)} />
            <button type="submit" lang={otherLocale(locale)}>
              {t(locale, "lang.switch")}
            </button>
          </form>

          <details className="mobile-menu">
            <summary aria-label={t(locale, "nav.menu")}>
              <Icon name="menu" size={20} />
            </summary>
            <div className="mobile-menu-panel">
              {nav.map((item) => (
                <Link key={item.href} href={item.href}>
                  {item.label}
                </Link>
              ))}
              <Link href="/favorites">{t(locale, "nav.favorites")}</Link>
              {phone ? (
                <a href={telHref(phone)} className="num" dir="ltr" style={{ color: "var(--gold-3)" }}>
                  {phone}
                </a>
              ) : null}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
