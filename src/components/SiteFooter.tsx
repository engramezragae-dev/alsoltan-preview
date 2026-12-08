import Link from "next/link";
import { t, type Locale } from "@/lib/i18n";
import { companyName, facebookUrl, publicContacts, isConfirmed, settingValue, type Setting } from "@/lib/settings";
import Icon from "./Icon";

export default function SiteFooter({ locale, settings }: { locale: Locale; settings: Map<string, Setting> }) {
  const contacts = publicContacts(settings);
  const fb = facebookUrl(settings);
  const username = isConfirmed(settings, "social_facebook_username_1") ? settingValue(settings, "social_facebook_username_1") : "";
  const name = companyName(settings, locale);
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <img src="/brand/logo-full.jpg" alt={name} width={190} height={109} />
            <p style={{ margin: 0, maxWidth: "34ch" }}>{t(locale, "about.lead")}</p>
          </div>

          <div>
            <h3>{t(locale, "footer.links")}</h3>
            <div className="footer-links">
              <Link href="/properties">{t(locale, "nav.properties")}</Link>
              <Link href="/services">{t(locale, "nav.services")}</Link>
              <Link href="/about">{t(locale, "nav.about")}</Link>
              <Link href="/favorites">{t(locale, "nav.favorites")}</Link>
              <Link href="/privacy">{t(locale, "footer.legal")}</Link>
            </div>
          </div>

          <div>
            <h3>{t(locale, "footer.contact")}</h3>
            <div className="footer-links">
              {contacts.map((item) => (
                <a key={item.key} href={item.href ?? "#"} dir={item.kind === "phone" || item.kind === "whatsapp" ? "ltr" : undefined}>
                  {item.kind === "phone" || item.kind === "whatsapp" ? item.value : t(locale, item.labelKey)}
                </a>
              ))}
              {!contacts.length ? <span className="tiny">{t(locale, "contact.pending")}</span> : null}
            </div>
          </div>

          <div>
            <h3>{t(locale, "footer.follow")}</h3>
            <div className="footer-links">
              {fb ? (
                <a href={fb} target="_blank" rel="noopener noreferrer nofollow">
                  <span className="row" style={{ gap: 8 }}>
                    <Icon name="facebook" size={16} /> Facebook
                    {username ? <span className="tiny muted">@{username}</span> : null}
                  </span>
                </a>
              ) : null}
              <Link href="/contact">{t(locale, "contact.formTitle")}</Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {year} {name}. {t(locale, "footer.rights")}
          </span>
          <span className="row" style={{ gap: 16 }}>
            <Link href="/privacy">{t(locale, "footer.legal")}</Link>
            <Link href="/admin/login">{t(locale, "footer.admin")}</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
