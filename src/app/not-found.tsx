import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export default async function NotFound() {
  const locale = await getLocale();
  return (
    <div className="container container-narrow" style={{ paddingBlock: "clamp(48px,10vw,120px)", textAlign: "center" }}>
      <span className="eyebrow" style={{ justifyContent: "center" }}>
        404
      </span>
      <h1 className="display" style={{ marginBlock: "14px 10px", fontSize: "clamp(1.8rem,3.6vw,2.8rem)" }}>
        {t(locale, "notfound.title")}
      </h1>
      <p className="lede" style={{ marginInline: "auto" }}>
        {t(locale, "notfound.text")}
      </p>
      <div className="row" style={{ justifyContent: "center", marginBlockStart: 18 }}>
        <Link href="/" className="btn btn-gold">
          {t(locale, "notfound.cta")}
        </Link>
        <Link href="/properties" className="btn btn-outline">
          {t(locale, "nav.properties")}
        </Link>
      </div>
    </div>
  );
}
