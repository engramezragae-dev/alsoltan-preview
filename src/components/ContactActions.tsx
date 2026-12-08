import { t, type Locale } from "@/lib/i18n";
import { publicContacts, whatsappHref, type Setting } from "@/lib/settings";
import Icon from "./Icon";

export default function ContactActions({
  locale,
  settings,
  message,
  compact = false,
}: {
  locale: Locale;
  settings: Map<string, Setting>;
  message?: string;
  compact?: boolean;
}) {
  const contacts = publicContacts(settings);
  const phone = contacts.find((c) => c.kind === "phone");
  const whatsapp = contacts.find((c) => c.kind === "whatsapp");
  const email = contacts.find((c) => c.kind === "email");

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row" style={{ gap: 8 }}>
        {phone ? (
          <a href={phone.href ?? "#"} className={`btn ${compact ? "btn-sm" : ""}`}>
            <Icon name="phone" size={16} />
            {t(locale, "prop.call")}
          </a>
        ) : null}
        {whatsapp ? (
          <a
            href={whatsappHref(whatsapp.value, message)}
            target="_blank"
            rel="noopener noreferrer"
            className={`btn btn-outline ${compact ? "btn-sm" : ""}`}
          >
            <Icon name="whatsapp" size={16} />
            {t(locale, "prop.whatsapp")}
          </a>
        ) : null}
        {email && !compact ? (
          <a href={email.href ?? "#"} className="btn btn-outline">
            <Icon name="mail" size={16} />
            {t(locale, "contact.email")}
          </a>
        ) : null}
      </div>
      {!phone && !whatsapp ? <p className="tiny muted" style={{ margin: 0 }}>{t(locale, "contact.pending")}</p> : null}
    </div>
  );
}
